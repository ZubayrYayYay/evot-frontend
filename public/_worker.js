export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const isBackend =
      url.pathname.startsWith("/api/") ||
      url.pathname.startsWith("/sanctum/");

    if (!isBackend) {
      return env.ASSETS.fetch(request);
    }

    url.protocol = "https:";
    url.hostname = "evot-api.zubayryayyay.com";
    url.port = "";

    const upstreamRequest = new Request(url.toString(), request);

    const upstream = await fetch(upstreamRequest, {
      redirect: "manual",
      cf: { cacheTtl: 0 },
    });

    const response = new Response(upstream.body, upstream);
    response.headers.set("Cache-Control", "private, no-store");

    return response;
  },
};
