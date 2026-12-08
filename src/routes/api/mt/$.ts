import { createFileRoute } from "@tanstack/react-router";

export function getUpstreamOrigin(configuredOrigin = import.meta.env.VITE_MT_API_ORIGIN) {
  return (configuredOrigin?.trim() || "https://apimousetrap.enki.dev.br").replace(/\/+$/, "");
}

const UPSTREAM = getUpstreamOrigin();

/**
 * Same-origin relay to the MouseTrap API. The browser blocks the API's
 * cross-site session cookie (preview runs in an iframe), so the relay hands
 * the cookie pairs back as `X-MT-Session` and turns that header into `Cookie`.
 */
export function createRelayHeaders(request: Request) {
  const headers = new Headers();
  for (const name of ["content-type", "x-csrf-token", "accept"]) {
    const v = request.headers.get(name);
    if (v) headers.set(name, v);
  }
  const session = request.headers.get("x-mt-session");
  if (session) headers.set("cookie", session);
  // This is a server-to-server call; the preview's changing browser Origin is not forwarded.
  return headers;
}

async function relay(request: Request, splat: string | undefined) {
  const url = new URL(request.url);
  const headers = createRelayHeaders(request);
  const body =
    request.method === "GET" || request.method === "HEAD" ? undefined : await request.text();
  const init: RequestInit = { method: request.method, headers, redirect: "manual" };
  if (body !== undefined) init.body = body;
  const upstream = await fetch(`${UPSTREAM}/${splat ?? ""}${url.search}`, init);

  const out = new Headers({ "Cache-Control": "no-store" });
  const ct = upstream.headers.get("content-type");
  if (ct) out.set("content-type", ct);
  const cookies = upstream.headers.getSetCookie?.() ?? [];
  if (cookies.length) out.set("x-mt-session", cookies.map((c) => c.split(";")[0]).join("; "));
  return new Response(await upstream.arrayBuffer(), { status: upstream.status, headers: out });
}

export const Route = createFileRoute("/api/mt/$")({
  server: {
    handlers: {
      GET: ({ request, params }) => relay(request, params._splat),
      POST: ({ request, params }) => relay(request, params._splat),
      PUT: ({ request, params }) => relay(request, params._splat),
      DELETE: ({ request, params }) => relay(request, params._splat),
    },
  },
});
