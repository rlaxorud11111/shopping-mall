import CommunityBoardPage from "@/app/components/community/CommunityBoardPage";
import { getPhotoReviewBoardList } from "@/lib/community";

type PhotoReviewsPageProps = {
  searchParams?: Promise<{ field?: string; q?: string; page?: string; mine?: string }>;
};

export default async function PhotoReviewsPage({ searchParams }: PhotoReviewsPageProps) {
  const params = await searchParams;
  const result = await getPhotoReviewBoardList({
    field: params?.field,
    query: params?.q,
    page: params?.page,
    mineOnly: params?.mine === "1",
  });

  return (
    <CommunityBoardPage
      title="포토리뷰"
      currentPath="/photo-reviews"
      posts={result.posts}
      totalCount={result.totalCount}
      page={result.page}
      pageSize={result.pageSize}
      field={result.field}
      query={result.query}
      mineOnly={params?.mine === "1"}
    />
  );
}
