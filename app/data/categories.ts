export type CategoryGroup = {
  title: string;
  slug: string;
  items: Array<{ label: string; slug: string }>;
};

export const megaMenuGroups: CategoryGroup[] = [
  {
    title: "상의",
    slug: "tops",
    items: [
      { label: "셔츠", slug: "shirts" },
      { label: "반팔", slug: "short-sleeve" },
      { label: "니트", slug: "knit" },
      { label: "맨투맨", slug: "sweatshirt" },
      { label: "후드", slug: "hoodie" },
    ],
  },
  {
    title: "하의",
    slug: "bottoms",
    items: [
      { label: "데님", slug: "denim" },
      { label: "슬랙스", slug: "slacks" },
      { label: "조거팬츠", slug: "jogger-pants" },
      { label: "반바지", slug: "shorts" },
      { label: "트레이닝", slug: "training-pants" },
    ],
  },
  {
    title: "아우터",
    slug: "outerwear",
    items: [
      { label: "블레이저", slug: "blazer" },
      { label: "가디건", slug: "cardigan" },
      { label: "점퍼", slug: "jumper" },
      { label: "코트", slug: "coat" },
      { label: "패딩", slug: "padding" },
    ],
  },
  {
    title: "신발",
    slug: "shoes",
    items: [
      { label: "스니커즈", slug: "sneakers" },
      { label: "로퍼", slug: "loafers" },
      { label: "부츠", slug: "boots" },
      { label: "샌들", slug: "sandals" },
      { label: "러닝화", slug: "running-shoes" },
    ],
  },
  {
    title: "액세서리",
    slug: "accessories",
    items: [
      { label: "가방", slug: "bag" },
      { label: "모자", slug: "hat" },
      { label: "벨트", slug: "belt" },
      { label: "양말", slug: "socks" },
      { label: "주얼리", slug: "jewelry" },
    ],
  },
];
