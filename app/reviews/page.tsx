import CommunityBoardPage from "@/app/components/community/CommunityBoardPage";
import { getReviewBoardList } from "@/lib/community";

type ReviewsPageProps = {
  searchParams?: Promise<{ field?: string; q?: string; page?: string; mine?: string }>;
};

export default async function ReviewsPage({ searchParams }: ReviewsPageProps) {
  const params = await searchParams;
  const result = await getReviewBoardList({
    field: params?.field,
    query: params?.q,
    page: params?.page,
    mineOnly: params?.mine === "1",
  });

  return (
    <CommunityBoardPage
      title="리뷰게시판"
      currentPath="/reviews"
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
