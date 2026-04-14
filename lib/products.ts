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

export type UiProductDetail = UiProduct & {
  images: string[];
  mainImage: string | null;
};

const numberFormatter = new Intl.NumberFormat("ko-KR");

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

export function mapDbProductToUi(product: DbProduct): UiProduct {
  const salePrice = typeof product.sale_price === "number" && product.sale_price > 0 ? product.sale_price : undefined;
  const tags = parseTextList(product.tags);
  const colorLabels = parseTextList(product.color_labels);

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
    image: product.image_url ?? undefined,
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

  const { data: productImagesData, error: productImagesError } = await supabase.from("product_images").select("*").eq("product_id", id);

  if (productImagesError) {
    throw new Error(`Failed to load product images: ${productImagesError.message}`);
  }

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

  const images = parsedImages.map((item) => item.url);
  const fallbackImage = typeof productData.image_url === "string" ? productData.image_url : null;

  if (images.length === 0 && fallbackImage) {
    images.push(fallbackImage);
  }

  const product = mapDbProductToUi(productData as DbProduct);

  return {
    ...product,
    images,
    mainImage: images[0] ?? null,
  };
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
