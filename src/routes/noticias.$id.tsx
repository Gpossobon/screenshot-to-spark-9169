import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { apiJson, ApiError, type Raw } from "@/lib/mt-api";
import { formatPublishedAt, mapApiNews } from "@/lib/portal-content";
import { portalHead } from "@/lib/portal-head";
import { PortalLayout, PortalSection } from "@/components/portal/PortalLayout";
import { ApiPageError, ApiNotFound } from "@/components/portal/ApiPageError";
const newsQuery = (id: string) =>
  queryOptions({
    queryKey: ["api-news", id],
    queryFn: async () => {
      try {
        return mapApiNews(await apiJson<Raw>(`/noticias/${encodeURIComponent(id)}`));
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) throw notFound();
        throw e;
      }
    },
    retry: false,
  });
export const Route = createFileRoute("/noticias/$id")({
  ssr: false,
  loader: ({ params, context }) => context.queryClient.ensureQueryData(newsQuery(params.id)),
  head: ({ loaderData }) => ({
    meta: [
      ...portalHead(
        loaderData?.title || "Notícia",
        loaderData?.summary || "Comunicados da MouseTrap Car Race.",
      ).meta,
      ...(loaderData?.image?.startsWith("https://")
        ? [
            { property: "og:image", content: loaderData.image },
            { name: "twitter:image", content: loaderData.image },
          ]
        : []),
    ],
  }),
  errorComponent: ApiPageError,
  notFoundComponent: ApiNotFound,
  component: NewsDetail,
});
function NewsDetail() {
  const { id } = Route.useParams();
  const { data: news } = useSuspenseQuery(newsQuery(id));
  return (
    <PortalLayout>
      <PortalSection>
        <Link to="/noticias" className="text-primary underline">
          Todas as notícias
        </Link>
        <article className="mt-8 max-w-3xl">
          <p className="text-sm text-muted-foreground">
            {news.category} · {formatPublishedAt(news.publishedAt)}
          </p>
          <h1 className="mt-3 font-headline text-3xl sm:text-4xl">{news.title}</h1>
          {news.image && (
            <img src={news.image} alt="" className="mt-6 aspect-video w-full object-cover" />
          )}
          <p className="mt-6 whitespace-pre-wrap text-lg leading-relaxed">{news.summary}</p>
        </article>
      </PortalSection>
    </PortalLayout>
  );
}
