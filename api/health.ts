// Slice 0 spike only: proves a function deploys next to the static web build.
// Replaced by api/quote.ts in slice 2.
export default {
  fetch: (): Response => Response.json({ ok: true }),
};
