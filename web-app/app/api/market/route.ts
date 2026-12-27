import { sources, parseRates, fallback, type Market } from "../../../lib/market"
import { today } from "../../../lib/farm"
export async function GET(request: Request) {
  const m = new URL(request.url).searchParams.get("m") as Market
  if (!Object.hasOwn(sources, m)) return new Response("Bad market", { status: 400 })
  try {
    const r = await fetch(sources[m], {
      signal: AbortSignal.timeout(6800),
      cf: { cacheEverything: true, cacheTtl: 3600 },
    })
    if (r.ok) {
      const data = parseRates(await r.text(), m, today())
      if (data) return Response.json(data, { headers: { "Cache-Control": "private,max-age=1800" } })
    }
  } catch {}
  return Response.json(fallback(m), { headers: { "Cache-Control": "private,max-age=120" } })
}
