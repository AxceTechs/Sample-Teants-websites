export const dynamic = "force-dynamic";
/** Called while someone is active. The proxy renews the login cookie on the way. */
export const GET = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
