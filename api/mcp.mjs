import worker from "./_worker.mjs";

async function handle(request) {
  const url = new URL(request.url);
  if (url.pathname === "/api/mcp") url.pathname = "/mcp";
  const forwarded =
    url.href === request.url
      ? request
      : new Request(url, {
          method: request.method,
          headers: request.headers,
          body:
            request.method === "GET" || request.method === "HEAD"
              ? undefined
              : request.body,
          duplex: "half",
        });
  return worker.fetch(forwarded, {
    TAROT_SECRET: process.env.TAROT_SECRET || "",
  });
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const DELETE = handle;
export const OPTIONS = handle;
