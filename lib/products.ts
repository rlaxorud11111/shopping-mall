import { getSupabaseClient } from "@/lib/supabase";

export type DbProduct = {
  id: string;
  slug: string | null;
  name: string;
  brand: string;
  category: string;
  subcategory: string | null;
  price: number;
  sale_price?: number | null;
  description: string | null;
  image_url: string | null;
  hover_image_url?: string | null;
  badge: string | null;
  is_best: boolean | null;
  sales_count: number | null;
  best_score: number | null;
  view_count: number | null;
  review_count: number | null;
  size_range?: string | null;
  color_count?: number | null;
  color_labels?: string[] | string | null;
  tags?: string[] | string | null;
  created_at: string;
};

export type UiProduct = {
  id: string;
  name: string;
  brand: string;
  category: string;
  subcategory: string;
  price: number;
  salePrice?: number;
  priceLabel: string;
  salePriceLabel?: string;
  description: string;
  badge?: string;
  image?: string;
  hoverImage?: string;
  sizeRange: string;
  keyword: string;
  tags: string[];
  colorCount: number;
  colorLabels: string[];
  isBest: boolean;
  salesCount: number;
  bestScore: number;
  viewCount: number;
  reviewCount: number;
  rating: number;
  createdAt: string;
};

export type ProductOptionAvailability = {
  value: string;
  stockQuantity: number;
  isSoldOut: boolean;
};

export type UiProductDetail = UiProduct & {
  images: string[];
  mainImage: string | null;
  galleryImages: string[];
  detailImages: string[];
  optionStocks: ProductOptionAvailability[];
  isSoldOut: boolean;
};

export type ProductReview = {
  id: string;
  content: string;
  rating: number;
  createdAt: string;
  reviewerName: string;
  purchaseSize: string;
  imageUrl: string | null;
  imageUrls: string[];
};

const numberFormatter = new Intl.NumberFormat("ko-KR");
const ANONYMOUS_REVIEW_MARKER = "[[ANON]]";
const NAME_REVIEW_MARKER_PREFIX = "[[NAME:";
const SIZE_REVIEW_MARKER_PREFIX = "[[SIZE:";

const CATEGORY_LABEL_MAP: Record<string, string> = {
  tops: "상의",
  bottoms: "하의",
  outerwear: "아우터",
  shoes: "슈즈",
  accessories: "액세서리",
  shirts: "셔츠",
  tshirts: "티셔츠",
  knitwear: "니트",
  hoodies: "후드",
  jackets: "자켓",
  coats: "코트",
  pants: "팬츠",
  denim: "데님",
  slacks: "슬랙스",
  sneakers: "스니커즈",
};

const CATEGORY_SIZE_FALLBACK: Record<string, string> = {
  tops: "M-XL",
  bottoms: "S-L",
  outerwear: "M-XL",
  shoes: "250-280",
  accessories: "ONE SIZE",
};

export function toKoreanCategoryLabel(label: string) {
  const normalized = label.trim().toLowerCase();
  return CATEGORY_LABEL_MAP[normalized] ?? label;
}

export function toPriceLabel(price: number) {
  return `₩${numberFormatter.format(price)}`;
}

function getStableSeed(value: string) {
  return value.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
}

function getFallbackReviewCount(product: Pick<DbProduct, "id" | "view_count" | "sales_count">) {
  const seed = getStableSeed(product.id);
  const base = 12 + (seed % 69);
  const viewBoost = Math.floor((product.view_count ?? 0) / 35);
  const salesBoost = Math.floor((product.sales_count ?? 0) / 12);
  return Math.max(8, Math.min(389, base + viewBoost + salesBoost));
}

function getFallbackRating(product: Pick<DbProduct, "id" | "review_count">) {
  const seed = getStableSeed(product.id);
  const reviewBoost = Math.min(4, Math.floor((product.review_count ?? 0) / 40));
  const raw = 4.3 + ((seed + reviewBoost) % 7) * 0.1;
  return Number(Math.min(4.9, raw).toFixed(1));
}

function getFallbackSizeRange(category: string) {
  return CATEGORY_SIZE_FALLBACK[category] ?? "M-L";
}

function isRecentProduct(createdAt: string) {
  const createdTime = new Date(createdAt).getTime();
  if (Number.isNaN(createdTime)) return false;

  const days = (Date.now() - createdTime) / (1000 * 60 * 60 * 24);
  return days <= 21;
}

function buildProductKey(product: Pick<DbProduct, "slug" | "name" | "brand" | "category" | "subcategory">) {
  if (product.slug) return `slug:${product.slug.trim().toLowerCase()}`;

  return [product.name, product.brand, product.category, product.subcategory ?? ""]
    .map((value) => value.trim().toLowerCase())
    .join("|");
}

function dedupeProducts(products: DbProduct[]) {
  const seenKeys = new Set<string>();

  return products.filter((product) => {
    const key = buildProductKey(product);
    if (seenKeys.has(key)) return false;
    seenKeys.add(key);
    return true;
  });
}

function parseTextList(value: string[] | string | null | undefined) {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);

  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseImageUrlField(value: string | null | undefined) {
  if (!value) return [];

  return value
    .split(/[|;,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function mapDbProductToUi(product: DbProduct): UiProduct {
  const salePrice = typeof product.sale_price === "number" && product.sale_price > 0 ? product.sale_price : undefined;
  const tags = parseTextList(product.tags);
  const colorLabels = parseTextList(product.color_labels);
  const parsedImageUrls = parseImageUrlField(product.image_url);
  const primaryImage = parsedImageUrls[0] ?? product.image_url ?? undefined;
  const hoverImage =
    (typeof product.hover_image_url === "string" && product.hover_image_url.trim().length > 0 ? product.hover_image_url.trim() : undefined) ??
    parsedImageUrls[1] ??
    undefined;

  const reviewCount = typeof product.review_count === "number" && product.review_count > 0 ? product.review_count : getFallbackReviewCount(product);
  const rating = getFallbackRating({ id: product.id, review_count: reviewCount });

  const isBest =
    typeof product.is_best === "boolean"
      ? product.is_best
      : product.badge === "BEST" || (product.best_score ?? 0) >= 70 || (product.sales_count ?? 0) >= 20 || (product.view_count ?? 0) >= 180;

  const resolvedBadge = product.badge ?? (isBest ? "BEST" : isRecentProduct(product.created_at) ? "NEW" : undefined);

  return {
    id: product.id,
    name: product.name,
    brand: product.brand,
    category: product.category,
    subcategory: product.subcategory ?? "",
    price: product.price,
    salePrice,
    priceLabel: toPriceLabel(product.price),
    salePriceLabel: salePrice ? toPriceLabel(salePrice) : undefined,
    description: product.description ?? "상품 설명 준비중",
    badge: resolvedBadge,
    image: primaryImage,
    hoverImage,
    sizeRange: product.size_range?.trim() || getFallbackSizeRange(product.category),
    keyword: tags[0] ?? product.category,
    tags,
    colorCount: typeof product.color_count === "number" ? product.color_count : colorLabels.length,
    colorLabels,
    isBest,
    salesCount: product.sales_count ?? 0,
    bestScore: product.best_score ?? 0,
    viewCount: product.view_count ?? 0,
    reviewCount,
    rating,
    createdAt: product.created_at,
  };
}

export async function getProducts(params?: { category?: string; subcategory?: string; sort?: string }) {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  let query = supabase.from("products").select("*");

  if (params?.category) query = query.eq("category", params.category);
  if (params?.subcategory) query = query.eq("subcategory", params.subcategory);

  switch (params?.sort) {
    case "popular":
    case "best":
      query = query.order("view_count", { ascending: false }).order("sales_count", { ascending: false });
      break;
    case "low-price":
      query = query.order("price", { ascending: true });
      break;
    case "high-price":
      query = query.order("price", { ascending: false });
      break;
    case "review":
      query = query.order("review_count", { ascending: false });
      break;
    case "new":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  const { data, error } = await query;

  if (error) {
    console.error("getProducts error:", error);
    return [];
  }

  return dedupeProducts(data ?? []).map(mapDbProductToUi);
}

export async function getProductById(id: string): Promise<UiProductDetail | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data: productData, error: productError } = await supabase.from("products").select("*").eq("id", id).single();

  if (productError) {
    if (productError.code === "PGRST116") return null;
    throw new Error(`Failed to load product: ${productError.message}`);
  }

  if (!productData) return null;

  const [{ data: productImagesData, error: productImagesError }, productStockResult, optionStockResult] = await Promise.all([
    supabase.from("product_images").select("*").eq("product_id", id),
    supabase.from("product_stocks").select("stock_quantity,is_sold_out").eq("product_id", id).maybeSingle(),
    supabase.from("product_option_stocks").select("option_value,stock_quantity,is_sold_out").eq("product_id", id),
  ]);

  if (productImagesError) {
    throw new Error(`Failed to load product images: ${productImagesError.message}`);
  }

  if (productStockResult.error && !productStockResult.error.message.includes("does not exist") && !productStockResult.error.message.includes("Could not find the table")) {
    throw new Error(`Failed to load product stock: ${productStockResult.error.message}`);
  }

  if (optionStockResult.error && !optionStockResult.error.message.includes("does not exist") && !optionStockResult.error.message.includes("Could not find the table")) {
    throw new Error(`Failed to load option stock: ${optionStockResult.error.message}`);
  }

  const optionStockRows = optionStockResult.data ?? [];

  const optionStocks: ProductOptionAvailability[] =
    optionStockRows.length > 0
      ? optionStockRows
          .map((row) => {
            const quantity = typeof row.stock_quantity === "number" ? row.stock_quantity : 0;
            const soldOut = row.is_sold_out === true || quantity <= 0;

            return {
              value: row.option_value,
              stockQuantity: quantity,
              isSoldOut: soldOut,
            };
          })
          .sort((a, b) => a.value.localeCompare(b.value))
      : [
          {
            value: productData.size_range?.trim() || getFallbackSizeRange(productData.category),
            stockQuantity: typeof productStockResult.data?.stock_quantity === "number" ? productStockResult.data.stock_quantity : 0,
            isSoldOut:
              productStockResult.data?.is_sold_out === true ||
              (typeof productStockResult.data?.stock_quantity === "number" ? productStockResult.data.stock_quantity <= 0 : true),
          },
        ];

  const parsedImages = (productImagesData ?? [])
    .map((item) => ({
      url:
        typeof item.image_url === "string"
          ? item.image_url
          : typeof item.url === "string"
            ? item.url
            : null,
      isMain: item.is_main === true,
      sortOrder: typeof item.sort_order === "number" ? item.sort_order : Number.MAX_SAFE_INTEGER,
      createdAt: typeof item.created_at === "string" ? item.created_at : "",
    }))
    .filter((item): item is { url: string; isMain: boolean; sortOrder: number; createdAt: string } => Boolean(item.url))
    .sort((a, b) => {
      if (a.isMain !== b.isMain) return a.isMain ? -1 : 1;
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      return a.createdAt.localeCompare(b.createdAt);
    });

  const fallbackImageUrls = parseImageUrlField(typeof productData.image_url === "string" ? productData.image_url : null);

  const mainCandidateImages = parsedImages.filter((item) => item.isMain).map((item) => item.url);
  const nonMainCandidateImages = parsedImages.filter((item) => !item.isMain).map((item) => item.url);

  let galleryImages = Array.from(new Set([...fallbackImageUrls, ...mainCandidateImages]));
  let detailImages = [...nonMainCandidateImages];

  if (galleryImages.length === 0 && parsedImages.length > 0) {
    galleryImages = [parsedImages[0].url];
    detailImages = parsedImages.slice(1).map((item) => item.url);
  }

  const galleryImageSet = new Set(galleryImages);
  detailImages = Array.from(new Set(detailImages.filter((image) => !galleryImageSet.has(image))));

  const resolvedMainImage = galleryImages[0] ?? null;

  const product = mapDbProductToUi(productData as DbProduct);

  return {
    ...product,
    images: galleryImages,
    mainImage: resolvedMainImage,
    galleryImages,
    detailImages,
    optionStocks,
    isSoldOut: optionStocks.every((option) => option.isSoldOut),
  };
}

function maskCustomerName(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return "고객";

  const chars = [...trimmed];
  if (chars.length === 1) return `${chars[0]}*`;
  if (chars.length === 2) return `${chars[0]}*`;
  return `${chars[0]}*${chars[chars.length - 1]}`;
}

async function resolveProfileNameMap(supabase: NonNullable<ReturnType<typeof getSupabaseClient>>, userIds: string[]) {
  const profileColumnCandidates = ["name", "full_name", "nickname"] as const;

  for (const columnName of profileColumnCandidates) {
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
        .filter((profile) => Boolean(profile?.id))
        .map((profile) => [profile.id, profile[columnName]?.trim() || "익명"]),
    );
  }

  return new Map<string, string>();
}

async function getProductReviewsInternal(productId: string, options?: { maskNames?: boolean }): Promise<ProductReview[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("product_reviews")
    .select("id,content,rating,created_at,image_url,user_id")
    .eq("product_id", productId)
    .order("created_at", { ascending: false });

  if (error) {
    if (error.message.includes('relation "public.product_reviews" does not exist') || error.message.includes("Could not find the table")) {
      return [];
    }
    console.error("getProductReviews error:", error);
    return [];
  }

  const rows = data ?? [];

  if (rows.length === 0) return [];

  const userIds = Array.from(new Set(rows.map((row) => row.user_id).filter((value): value is string => typeof value === "string" && value.length > 0)));

  let profileNameMap = new Map<string, string>();

  if (userIds.length > 0) {
    profileNameMap = await resolveProfileNameMap(supabase, userIds);
  }

  return rows.map((row) => {
    const rawContent = typeof row.content === "string" ? row.content : "";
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

    let purchaseSize = "선택안함";
    if (contentCursor.startsWith(SIZE_REVIEW_MARKER_PREFIX)) {
      const markerEndIndex = contentCursor.indexOf("]]", SIZE_REVIEW_MARKER_PREFIX.length);
      if (markerEndIndex > SIZE_REVIEW_MARKER_PREFIX.length) {
        purchaseSize = contentCursor.slice(SIZE_REVIEW_MARKER_PREFIX.length, markerEndIndex) || "선택안함";
        contentCursor = contentCursor.slice(markerEndIndex + 2);
      }
    }

    const content = contentCursor;
    const profileName = profileNameFromContent || profileNameMap.get(row.user_id) || "고객";
    const imageUrls = parseImageUrlField(typeof row.image_url === "string" ? row.image_url : null);

    return {
      id: row.id,
      content,
      rating: typeof row.rating === "number" ? row.rating : 0,
      createdAt: typeof row.created_at === "string" ? row.created_at : "",
      reviewerName: options?.maskNames === false ? profileName : isAnonymous ? "익명" : maskCustomerName(profileName),
      purchaseSize,
      imageUrl: imageUrls[0] ?? null,
      imageUrls,
    };
  });
}

export async function getProductReviews(productId: string): Promise<ProductReview[]> {
  return getProductReviewsInternal(productId, { maskNames: true });
}

export async function getProductReviewsForAdmin(productId: string): Promise<ProductReview[]> {
  return getProductReviewsInternal(productId, { maskNames: false });
}

export async function incrementProductViewCount(productId: string) {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { data: authData } = await supabase.auth.getUser();
  const userId = authData.user?.id;

  if (userId) {
    const { data: existingView, error: existingViewError } = await supabase
      .from("product_views")
      .select("id")
      .eq("user_id", userId)
      .eq("product_id", productId)
      .maybeSingle();

    if (existingViewError) {
      return;
    }

    if (existingView) {
      return;
    }

    const { error: insertViewError } = await supabase.from("product_views").insert({
      user_id: userId,
      product_id: productId,
    });

    if (insertViewError) {
      return;
    }
  }

  const { data, error } = await supabase.from("products").select("view_count").eq("id", productId).maybeSingle();

  if (error || !data) {
    return;
  }

  const currentViewCount = typeof data.view_count === "number" ? data.view_count : 0;

  await supabase.from("products").update({ view_count: currentViewCount + 1 }).eq("id", productId);
}

export async function getWeeklyBestProducts(limit = 8) {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("best_score", { ascending: false })
      .order("sales_count", { ascending: false })
      .limit(limit);

    if (error) {
      console.error("getWeeklyBestProducts error:", error);
      return [];
    }

    return dedupeProducts(data ?? []).map(mapDbProductToUi);
  } catch (error) {
    console.error("getWeeklyBestProducts error:", error);
    return [];
  }
}
