import "server-only";

import { createServerSupabaseClient } from "@/lib/supabase-server";

export type HomeBannerItem = {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  linkUrl: string | null;
  sortOrder: number;
};

const DEFAULT_HOME_BANNERS: HomeBannerItem[] = [
  {
    id: "default-1",
    title: "PREMIUM COTTON T-SHIRT",
    subtitle: "Lightweight Essentials",
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
    linkUrl: "/products",
    sortOrder: 1,
  },
  {
    id: "default-2",
    title: "MODERN DAILY LOOK",
    subtitle: "Relaxed Oversized Mood",
    image: "https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?auto=format&fit=crop&w=900&q=80",
    linkUrl: "/products",
    sortOrder: 2,
  },
  {
    id: "default-3",
    title: "COOLING SUMMER PANTS",
    subtitle: "Clean Wide Silhouette",
    image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80",
    linkUrl: "/products",
    sortOrder: 3,
  },
  {
    id: "default-4",
    title: "URBAN MINIMAL JACKET",
    subtitle: "Seasonless Layering",
    image: "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80",
    linkUrl: "/products",
    sortOrder: 4,
  },
  {
    id: "default-5",
    title: "EASY DAILY SHIRT",
    subtitle: "Soft Touch Fabric",
    image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80",
    linkUrl: "/products",
    sortOrder: 5,
  },
  {
    id: "default-6",
    title: "WIDE FIT DENIM LINE",
    subtitle: "Modern Street Mood",
    image: "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80",
    linkUrl: "/products",
    sortOrder: 6,
  },
];

function isMissingTable(message: string) {
  return message.includes("does not exist") || message.includes("Could not find the table");
}

export async function getPublicHomeBanners(): Promise<HomeBannerItem[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return DEFAULT_HOME_BANNERS;
  }

  const { data, error } = await supabase
    .from("home_banners")
    .select("id,title,subtitle,image_url,link_url,sort_order,is_active")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    if (isMissingTable(error.message)) {
      return DEFAULT_HOME_BANNERS;
    }

    return DEFAULT_HOME_BANNERS;
  }

  const mapped = (data ?? []).map((item) => ({
    id: item.id,
    title: item.title,
    subtitle: item.subtitle ?? "",
    image: item.image_url,
    linkUrl: item.link_url ?? null,
    sortOrder: typeof item.sort_order === "number" ? item.sort_order : 0,
  }));

  return mapped.length > 0 ? mapped : DEFAULT_HOME_BANNERS;
}
