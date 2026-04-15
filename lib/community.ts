import "server-only";

import { createServerSupabaseClient } from "@/lib/supabase-server";

export type CommunitySearchField = "writer" | "title" | "content";
export type CommunityPostSource = "qna" | "product_reviews";

export type CommunityPost = {
  id: string;
  title: string;
  author: string;
  createdAt: string;
  viewCount: number;
  rating: number;
  content: string;
  imageUrl: string | null;
  userId: string | null;
  source: CommunityPostSource;
};

type CommunityListParams = {
  field?: string;
  query?: string;
  page?: string;
  pageSize?: number;
  photoOnly?: boolean;
  mineOnly?: boolean;
};

export type CommunityListResult = {
  posts: CommunityPost[];
  totalCount: number;
  page: number;
  pageSize: number;
  field: CommunitySearchField;
  query: string;
};

export type CommunityPostDetail = CommunityPost & {
  canEdit: boolean;
};

const ANONYMOUS_REVIEW_MARKER = "[[ANON]]";
const NAME_REVIEW_MARKER_PREFIX = "[[NAME:";
const SIZE_REVIEW_MARKER_PREFIX = "[[SIZE:";

function isTableMissingErrorMessage(message: string) {
  return message.includes("does not exist") || message.includes("Could not find the table") || (message.includes("relation") && message.includes("does not exist"));
}

function toRecordArray(rows: unknown): Record<string, unknown>[] {
  if (!Array.isArray(rows)) return [];
  return rows.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null);
}

function pickStringValue(row: Record<string, unknown>, keys: string[], fallback = "") {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return fallback;
}

function pickNumberValue(row: Record<string, unknown>, keys: string[], fallback = 0) {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
  }
  return fallback;
}

async function fetchRowsByTableCandidates(candidates: CommunityPostSource[]) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const mergedRows: Array<Record<string, unknown> & { __source: CommunityPostSource }> = [];

  for (const tableName of candidates) {
    const { data, error } = await supabase.from(tableName).select("*");

    if (error) {
      if (isTableMissingErrorMessage(error.message)) {
        continue;
      }
      console.error(`fetchRowsByTableCandidates(${tableName}) error:`, error);
      continue;
    }

    mergedRows.push(...toRecordArray(data).map((row) => ({ ...row, __source: tableName })));
  }

  return mergedRows;
}

async function resolveAuthorNamesByUserId(rows: Record<string, unknown>[]) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return new Map<string, string>();

  const userIds = Array.from(new Set(rows.map((row) => row.user_id).filter((value): value is string => typeof value === "string" && value.trim().length > 0)));

  if (userIds.length === 0) return new Map<string, string>();

  const columnCandidates = ["name", "full_name", "nickname"] as const;

  for (const columnName of columnCandidates) {
    const { data, error } = await supabase.from("profiles").select(`id,${columnName}`).in("id", userIds);

    if (error) {
      const isMissingColumn = error.message.includes("column") && error.message.includes("does not exist");
      if (isMissingColumn || error.message.includes("Could not find the '")) {
        continue;
      }
      return new Map<string, string>();
    }

    if (!data) {
      return new Map<string, string>();
    }

    return new Map(
      (data as Array<{ id: string; [key: string]: string | null }>)
        .filter((row) => Boolean(row?.id))
        .map((row) => [row.id, row[columnName]?.trim() || "익명"]),
    );
  }

  return new Map<string, string>();
}

function maskDisplayName(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return "익명";

  const chars = [...trimmed];
  if (chars.length === 1) return `${chars[0]}*`;
  if (chars.length === 2) return `${chars[0]}*`;
  return `${chars[0]}*${chars[chars.length - 1]}`;
}

function parseReviewContent(rawContent: string) {
  const isAnonymous = rawContent.startsWith(ANONYMOUS_REVIEW_MARKER);
  let contentCursor = isAnonymous ? rawContent.slice(ANONYMOUS_REVIEW_MARKER.length) : rawContent;

  let profileNameFromContent = "";
  if (contentCursor.startsWith(NAME_REVIEW_MARKER_PREFIX)) {
    const nameMarkerEndIndex = contentCursor.indexOf("]]", NAME_REVIEW_MARKER_PREFIX.length);
    if (nameMarkerEndIndex > NAME_REVIEW_MARKER_PREFIX.length) {
      profileNameFromContent = contentCursor.slice(NAME_REVIEW_MARKER_PREFIX.length, nameMarkerEndIndex).trim();
      contentCursor = contentCursor.slice(nameMarkerEndIndex + 2);
    }
  }

  if (contentCursor.startsWith(SIZE_REVIEW_MARKER_PREFIX)) {
    const markerEndIndex = contentCursor.indexOf("]]", SIZE_REVIEW_MARKER_PREFIX.length);
    if (markerEndIndex > SIZE_REVIEW_MARKER_PREFIX.length) {
      contentCursor = contentCursor.slice(markerEndIndex + 2);
    }
  }

  return {
    isAnonymous,
    profileNameFromContent,
    content: contentCursor,
  };
}

function getPrimaryImageUrl(rawValue: string) {
  return rawValue
    .split(/[|;,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)[0] ?? null;
}

function normalizePosts(rows: Array<Record<string, unknown> & { __source?: CommunityPostSource }>, authorNameMap: Map<string, string>) {
  return rows.map((row, index): CommunityPost => {
    const id = pickStringValue(row, ["id", "post_id", "review_id"]) || `row-${index + 1}`;
    const rawTitle = pickStringValue(row, ["title", "subject", "name"], "");
    const rawContent = pickStringValue(row, ["content", "body", "description"], "");
    const parsedContent = parseReviewContent(rawContent);
    const content = parsedContent.content;
    const title = rawTitle || (content ? `${content.slice(0, 28)}${content.length > 28 ? "..." : ""}` : "제목 없음");
    const createdAt = pickStringValue(row, ["created_at", "createdAt", "date", "inserted_at"], "");
    const directAuthor = row.__source === "qna" ? pickStringValue(row, ["author", "writer", "user_name", "name"], "") : "";
    const userId = pickStringValue(row, ["user_id"], "") || null;
    const rawAuthor =
      parsedContent.profileNameFromContent ||
      (userId ? authorNameMap.get(userId) ?? "익명" : directAuthor || "익명");
    const author = parsedContent.isAnonymous ? "익명" : maskDisplayName(rawAuthor);
    const viewCount = pickNumberValue(row, ["view_count", "views", "hit", "read_count"], 0);
    const rating = pickNumberValue(row, ["rating", "score"], 0);
    const imageUrl = getPrimaryImageUrl(pickStringValue(row, ["image_url", "imageUrl", "photo_url"], ""));
    const source = row.__source ?? "product_reviews";

    return {
      id,
      title,
      author,
      createdAt,
      viewCount,
      rating,
      content,
      imageUrl,
      userId,
      source,
    };
  });
}

function normalizeField(field?: string): CommunitySearchField {
  if (field === "writer" || field === "title" || field === "content") {
    return field;
  }
  return "title";
}

function normalizePage(page?: string) {
  const parsed = Number(page);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.floor(parsed);
}

function filterPosts(posts: CommunityPost[], field: CommunitySearchField, query: string) {
  if (!query) return posts;

  const normalized = query.toLowerCase();

  return posts.filter((post) => {
    if (field === "writer") return post.author.toLowerCase().includes(normalized);
    if (field === "content") return post.content.toLowerCase().includes(normalized);
    return post.title.toLowerCase().includes(normalized);
  });
}

function sortPostsByCreatedAt(posts: CommunityPost[]) {
  return [...posts].sort((a, b) => {
    const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bTime - aTime;
  });
}

async function getCurrentUserId() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user?.id ?? null;
}

function buildListResult(allPosts: CommunityPost[], params?: CommunityListParams, currentUserId?: string | null): CommunityListResult {
  const pageSize = params?.pageSize ?? 10;
  const field = normalizeField(params?.field);
  const query = params?.query?.trim() ?? "";
  const page = normalizePage(params?.page);

  const sortedPosts = sortPostsByCreatedAt(allPosts);
  const byMine = params?.mineOnly && currentUserId ? sortedPosts.filter((post) => post.userId === currentUserId) : sortedPosts;
  const byPhoto = params?.photoOnly ? byMine.filter((post) => Boolean(post.imageUrl)) : byMine;
  const filtered = filterPosts(byPhoto, field, query);
  const totalCount = filtered.length;
  const start = (page - 1) * pageSize;
  const posts = filtered.slice(start, start + pageSize);

  return {
    posts,
    totalCount,
    page,
    pageSize,
    field,
    query,
  };
}

export async function getQnaBoardList(params?: CommunityListParams): Promise<CommunityListResult> {
  const rows = await fetchRowsByTableCandidates(["qna"]);
  const authorNameMap = await resolveAuthorNamesByUserId(rows);
  const posts = normalizePosts(rows, authorNameMap);
  const currentUserId = await getCurrentUserId();
  return buildListResult(posts, params, currentUserId);
}

export async function getReviewBoardList(params?: CommunityListParams): Promise<CommunityListResult> {
  const rows = await fetchRowsByTableCandidates(["product_reviews"]);
  const authorNameMap = await resolveAuthorNamesByUserId(rows);
  const posts = normalizePosts(rows, authorNameMap);
  const currentUserId = await getCurrentUserId();
  return buildListResult(posts, params, currentUserId);
}

export async function getPhotoReviewBoardList(params?: CommunityListParams): Promise<CommunityListResult> {
  const rows = await fetchRowsByTableCandidates(["product_reviews"]);
  const authorNameMap = await resolveAuthorNamesByUserId(rows);
  const posts = normalizePosts(rows, authorNameMap);
  const currentUserId = await getCurrentUserId();
  return buildListResult(posts, { ...params, photoOnly: true }, currentUserId);
}

export async function getReviewPostDetail(id: string): Promise<CommunityPostDetail | null> {
  const rows = await fetchRowsByTableCandidates(["product_reviews"]);
  const authorNameMap = await resolveAuthorNamesByUserId(rows);
  const posts = normalizePosts(rows, authorNameMap);
  const target = posts.find((post) => post.id === id) ?? null;

  if (!target) return null;

  const currentUserId = await getCurrentUserId();
  const canEdit = Boolean(currentUserId && target.userId === currentUserId && target.source === "product_reviews");

  return {
    ...target,
    canEdit,
  };
}

export async function reportProductReview(id: string, reason: string) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase 연결에 실패했습니다.");
  }

  const normalizedReason = reason.trim();
  if (normalizedReason.length < 2) {
    throw new Error("invalid-reason");
  }

  const { data: authData } = await supabase.auth.getUser();
  const userId = authData.user?.id;
  if (!userId) {
    throw new Error("not-authenticated");
  }

  const { data: reviewRow, error: reviewError } = await supabase.from("product_reviews").select("id,user_id").eq("id", id).maybeSingle();

  if (reviewError) {
    throw new Error("failed");
  }

  if (!reviewRow) {
    throw new Error("not-found");
  }

  if (reviewRow.user_id === userId) {
    throw new Error("own-review");
  }

  const { data: existingPendingReport, error: existingReportError } = await supabase
    .from("product_review_reports")
    .select("id")
    .eq("review_id", id)
    .eq("reporter_id", userId)
    .eq("status", "pending")
    .maybeSingle();

  if (existingReportError) {
    const isMissingTable = isTableMissingErrorMessage(existingReportError.message);
    if (isMissingTable) {
      throw new Error("report-table-missing");
    }
    throw new Error("failed");
  }

  if (existingPendingReport) {
    throw new Error("already-reported");
  }

  const { error: insertError } = await supabase.from("product_review_reports").insert({
    review_id: id,
    reporter_id: userId,
    reason: normalizedReason,
    status: "pending",
  });

  if (insertError) {
    const isMissingTable = isTableMissingErrorMessage(insertError.message);
    if (isMissingTable) {
      throw new Error("report-table-missing");
    }
    throw new Error("failed");
  }
}

export async function updateMyProductReview(id: string, payload: { content: string; rating: number; source?: CommunityPostSource; imageUrl?: string | null }) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase 연결에 실패했습니다.");
  }

  const { data: authData } = await supabase.auth.getUser();
  const userId = authData.user?.id;
  if (!userId) {
    throw new Error("로그인 후 수정할 수 있습니다.");
  }

  const { error } = await supabase
    .from("product_reviews")
    .update({
      title: payload.content.trim().slice(0, 30),
      content: payload.content.trim(),
      rating: payload.rating,
      ...(payload.imageUrl !== undefined ? { image_url: payload.imageUrl } : {}),
    })
    .eq("id", id)
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message || "리뷰 수정에 실패했습니다.");
  }
}

export async function deleteMyProductReview(id: string) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase 연결에 실패했습니다.");
  }

  const { data: authData } = await supabase.auth.getUser();
  const userId = authData.user?.id;
  if (!userId) {
    throw new Error("로그인 후 삭제할 수 있습니다.");
  }

  const { error } = await supabase.from("product_reviews").delete().eq("id", id).eq("user_id", userId);

  if (error) {
    throw new Error(error.message || "리뷰 삭제에 실패했습니다.");
  }
}
