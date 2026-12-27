import { places, weatherUrl } from "../../../lib/farm"
export async function GET(request: Request) {
  const city = new URL(request.url).searchParams.get("city") || ""
  if (!Object.hasOwn(places, city)) return new Response("Bad city", { status: 400 })
  try {
    const result = await fetch(weatherUrl(city), {
      signal: AbortSignal.timeout(5400),
      cf: { cacheTtl: 900, cacheEverything: true },
    })
    if (result.ok) {
      const data = (await result.json()) as { current: unknown; daily: unknown }
      if (data.current && data.daily)
        return Response.json(data, { headers: { "Cache-Control": "private,max-age=600" } })
    }
  } catch {}
  return Response.json({ error: "unavailable" }, { status: 503 })
}
