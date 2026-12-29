import { markets, stateRates, dateOK, yardDay, yardLinks, type Feed } from "../../../lib/market"
import { today } from "../../../lib/farm"
async function getSource(url: string, signal: AbortSignal, body?: URLSearchParams) {
  const r = await fetch(url, {
    signal,
    ...(body ? { method: "POST", body } : { cf: { cacheEverything: true, cacheTtl: 1200 } }),
  })
  if (!r.ok) throw Error("Source unavailable")
  return r
}
async function getYard(m: string, date: string, checked: string, signal: AbortSignal) {
  const localDate = date.split("-").reverse().join("/")
  if (m === "રાજકોટ") {
    const r = await getSource(
      "https://www.apmcrajkot.com/home/get_daily_rates",
      signal,
      new URLSearchParams({ date: localDate }),
    )
    return yardDay(m, date, checked, await r.json())
  }
  const html = await Promise.all(
    [1, 2, 3].map(async (n) => {
      const q = new URLSearchParams({ date: localDate, jansi_type: String(n) })
      return (await getSource("https://apmcjunagadh.org/daily-rates-ajax-list?" + q, signal)).text()
    }),
  )
  return yardDay(m, date, checked, html)
}
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams,
    market = params.get("m") || "",
    date = params.get("date") || "",
    checked = today()
  if (!markets.includes(market) || (date && (!dateOK(date, checked) || !Object.hasOwn(yardLinks, market))))
    return new Response("Invalid market or date", { status: 400 })
  const signal = AbortSignal.timeout(10000),
    headers = { "Cache-Control": "private, max-age=600" }
  try {
    if (date) {
      const day = await getYard(market, date, checked, signal)
      return Response.json(day ? [day] : [], { headers })
    }
    const read = async (folder: string) =>
      (await (
        await getSource(
          "https://raw.githubusercontent.com/vivekg7/mandi/data/" + folder + "/gujarat.json",
          signal,
        )
      ).json()) as Feed
    const [prices, history] = await Promise.all([
      read("states").catch(() => null),
      read("history").catch(() => null),
    ])
    const days = stateRates(market, prices, history, checked)
    if (days.length) return Response.json(days, { headers })
  } catch {}
  return Response.json([], { status: 503, headers: { "Cache-Control": "no-store" } })
}
