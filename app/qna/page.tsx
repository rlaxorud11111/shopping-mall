import CommunityBoardPage from "@/app/components/community/CommunityBoardPage";
import { getQnaBoardList } from "@/lib/community";

type QnaPageProps = {
  searchParams?: Promise<{ field?: string; q?: string; page?: string }>;
};

export default async function QnaPage({ searchParams }: QnaPageProps) {
  const params = await searchParams;
  const result = await getQnaBoardList({
    field: params?.field,
    query: params?.q,
    page: params?.page,
  });

  return (
    <CommunityBoardPage
      title="Q&A"
      currentPath="/qna"
      posts={result.posts}
      totalCount={result.totalCount}
      page={result.page}
      pageSize={result.pageSize}
      field={result.field}
      query={result.query}
    />
  );
}
