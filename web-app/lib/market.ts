import yards from "./yards.json" with { type: "json" }
import names from "./commodities.json" with { type: "json" }

export type Market = string
// INR per 20 kg. A two-element row is the modal price only.
export type Row = [name: string, price: number, high?: number]
export type Rates = {
  market: string
  date: string
  checked: string
  snapshot: boolean
  source: "yard" | "mandi"
  rows: Row[]
}
const yardMap: Record<string, string> = yards,
  crops: Record<string, string> = names
export const markets = Object.values(yards).sort((a, b) => a.localeCompare(b, "gu"))
export const yardLinks: Record<string, string> = {
  રાજકોટ: "https://www.apmcrajkot.com/daily_rates",
  જૂનાગઢ: "https://apmcjunagadh.org/daily-rates",
}
export function dateOK(d: string, limit: string) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(d) &&
    d >= "2000-01-01" &&
    d <= limit &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().startsWith(d)
  )
}
export function per20(q: unknown) {
  return typeof q === "number" && q > 0 && Number.isFinite(q) ? Math.round(q * 20) / 100 : 0
}
const varieties = new Map(
  Object.entries({
    Other: "",
    Local: "સ્થાનિક",
    Bold: "જાડી",
    Sharbati: "શરબતી",
    Deshi: "દેશી",
    "Deshi Red": "દેશી લાલ",
    "Deshi White": "દેશી સફેદ",
    Desi: "દેશી",
    "Desi (Whole)": "દેશી આખા",
    "Desi(Whole)": "દેશી આખા",
    "Narma BT Cotton": "બી.ટી.",
    White: "સફેદ",
    "White (whole)": "સફેદ આખા",
    "White (SAFED)": "સફેદ",
    Red: "લાલ",
    Yellow: "પીળી",
    Black: "કાળા",
    Green: "લીલી",
    Average: "મધ્યમ",
    Medium: "મધ્યમ",
    Large: "મોટા",
    Best: "ઉત્તમ",
    Lokwan: "લોકવન",
    "Lokwan Gujrat": "લોકવન ગુજરાત",
    "Cotton (Ginned)": "રૂ",
    "Cotton (Unginned)": "કાચો",
    "Jowar ( White)": "સફેદ",
    "Jowar (Yellow)": "પીળી",
    Bansi: "બંસી",
    Nasik: "નાસિક",
    Hybrid: "હાઇબ્રિડ",
    "A-1, Green": "A-1 લીલા",
    "Rajasthan Tukdi": "રાજસ્થાન ટુકડી",
    "Paddy Medium": "મધ્યમ",
    "Paddy fine": "ઝીણી",
    Round: "ગોળ",
    Kalyan: "કલ્યાણ",
    "Big (With Shell)": "મોટી (છાલ સાથે)",
    Seed: "બીજ",
    "Banana - Ripe": "પાકાં",
    "Grade A": "ગ્રેડ A",
    "Grade B": "ગ્રેડ B",
    FAQ: "",
  }),
)
const redundant = new Set([
  "Arhar (Whole)",
  "Black Gram (Whole)",
  "Green (Whole)",
  "Beans (Whole)",
  "Paddy",
  "Bhindi",
  "Caster",
  "Soyabeen",
  "Suva",
  "Seethaphal",
  "Pomogranate",
  "Sapota",
  "Peas cod",
  "Guaar",
  "Gwar",
  "Horse gram (Whole)",
  "Methiseeds",
  "Coriander",
  "Mousambi",
  "Mataki (W)",
  "Moath (W)",
  "Green Chilly",
  "Green Ginger",
  "Ber(Zizyphus)",
  "Pigeon Pea (Arhar Fali)",
  "Whole",
])
function label(c: string, v: string, g: string) {
  const base = Object.hasOwn(crops, c) ? crops[c] : c
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "")
  const kind = varieties.get(v) ?? (redundant.has(v) || norm(c).startsWith(norm(v)) ? "" : v)
  const grade = varieties.get(g) ?? g
  return [base, kind, kind === grade ? "" : grade].filter(Boolean).join(" ")
}
export type Feed = { v: number; state: string; days?: string[]; series?: unknown[]; rows?: unknown[] }
export function stateRates(
  market: string,
  quotes: Feed | null,
  history: Feed | null,
  checked: string,
  snapshot = false,
): Rates[] {
  const raw = Object.keys(yardMap).find((k) => yardMap[k] === market)
  if (!raw) return []
  const days = new Map<string, Map<string, Row>>()
  function add(r: unknown[], date: string, a: number, b?: number) {
    if (!a || !dateOK(date, checked)) return
    if (!days.has(date)) days.set(date, new Map())
    const key = JSON.stringify(r.slice(0, 5)),
      name = label(String(r[2]), String(r[3]), String(r[4]))
    if (name && name.length <= 78) days.get(date)!.set(key, b === undefined ? [name, a] : [name, a, b])
  }
  if (
    history?.v === 1 &&
    history.state === "Gujarat" &&
    Array.isArray(history.days) &&
    Array.isArray(history.series)
  ) {
    const dates = history.days
    for (const r of history.series) {
      if (!Array.isArray(r) || r[1] !== raw || !Array.isArray(r[5]) || r[5].length !== dates.length) continue
      dates.forEach((date, i) => add(r, date, per20(r[5][i])))
    }
  }
  if (quotes?.v === 1 && quotes.state === "Gujarat" && Array.isArray(quotes.rows)) {
    for (const r of quotes.rows) {
      if (!Array.isArray(r) || r[1] !== raw) continue
      const a = per20(r[6]),
        b = per20(r[7])
      if (a && b >= a) add(r, r[5], a, b)
      else add(r, r[5], per20(r[8]))
    }
  }
  return Array.from(days, ([date, records]) => {
    const rows = Array.from(records.values()),
      seen = new Set<string>()
    for (const row of rows) {
      const orig = row[0]
      let n = 1
      while (seen.has(row[0])) row[0] = orig + " (" + ++n + ")"
      seen.add(row[0])
    }
    return { market, date, checked, snapshot, source: "mandi" as const, rows }
  }).sort((a, b) => b.date.localeCompare(a.date))
}
function clean(s: string) {
  return s
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
}
export function yardDay(
  market: string,
  date: string,
  checked: string,
  payload: unknown,
  snapshot = false,
): Rates | null {
  if (!dateOK(date, checked)) return null
  const rows: Row[] = []
  function add(raw: string, low: unknown, high: unknown, veg = false) {
    let key = clean(raw)
      .replace(/^જીરૂ$/, "જીરું")
      .replace("ડુંગળી સુકી", "ડુંગળી સૂકી")
      .replace(/^લસણ સુકુ$/, "લસણ")
      .replace(/^મકાઇ/, "મકાઈ")
    if (veg && ["વટાણા", "મેથી"].includes(key)) key = key === "વટાણા" ? "લીલા વટાણા" : "મેથીની ભાજી"
    const a = Number(low),
      b = Number(high)
    if (key && key.length <= 80 && a > 0 && a <= b && Number.isFinite(b) && !rows.some((r) => r[0] === key))
      rows.push([key, a, b])
  }
  if (market === "જૂનાગઢ" && Array.isArray(payload)) {
    for (const html of payload) {
      if (typeof html !== "string") continue
      for (const [tr] of html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)) {
        const cells = Array.from(tr.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi), (x) => clean(x[1]))
        if (cells.length === 5 && /^\d+$/.test(cells[0])) add(cells[1], cells[2], cells[3])
      }
    }
  }
  if (market === "રાજકોટ" && payload && typeof payload === "object") {
    const p = payload as Record<string, unknown>
    for (const list of [p.data, p.datas]) {
      if (!Array.isArray(list)) return null
      for (const r of list)
        if (r?.date === date && typeof r.jansi_gujarati_name === "string")
          add(r.jansi_gujarati_name, r.lowrate, r.highrate, r.jansi_type === "veg")
    }
  }
  return rows.length ? { market, date, checked, snapshot, source: "yard", rows } : null
}
export function mergeDays(market: string, ...batches: Rates[][]) {
  const byDate = new Map<string, Rates>()
  for (const list of batches)
    for (const d of list) {
      if (d?.market !== market || !dateOK(d.date, d.checked) || !Array.isArray(d.rows) || !d.rows.length)
        continue
      const old = byDate.get(d.date)
      if (!old || (old.source !== d.source ? d.source === "yard" : d.checked >= old.checked))
        byDate.set(d.date, d)
    }
  return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date))
}
export function onDay(days: Rates[], date: string): Rates | undefined {
  return date ? days.find((d) => d.date === date) : days[0]
}
export function searchCrop(s: string) {
  return s
    .trim()
    .toLowerCase()
    .replace(/બટાટા/g, "બટેટા")
    .replace(/જીરૂં?/g, "જીરું")
    .replace(/મકાઇ/g, "મકાઈ")
    .replace(/ટામેટાં?/g, "ટમેટા")
    .replace(/મગફળી ઝીણી/g, "મગફળી જીણી")
}

// A priority is a commodity, not a substring (e.g. cottonseed is not cotton).
export const mainCrops = [
  "કપાસ", "મગફળી", "જીરું", "ધાણા", "એરંડા", "તલ", "સોયાબીન",
  "ઘઉં", "બાજરી", "તુવેર", "મગ", "ડુંગળી", "લસણ", "અડદ",
]
const cropAliases = [
  "kapas cotton kapash", "mangfali magfali magfadi mungfali sing groundnut peanut",
  "jiru jeeru jeera jira cumin", "dhana dhaniya coriander", "arenda eranda erand aranda castor",
  "tal til sesame", "soyabin soyabean soybean", "ghau ghav gahu gehu wheat",
  "bajri bajra millet", "tuver tuvar tur arhar", "mag mug mung moong", "dungli dungali onion",
  "lasan lahsun garlic", "adad udad urad",
].map((s) => s.split(" "))
const canonical: Record<string, string> = {
  બાજરો: "બાજરી", તલી: "તલ", સોયાબિન: "સોયાબીન",
  એરંડો: "એરંડા", એરંડ: "એરંડા", ધાણાં: "ધાણા", સિંગદાણા: "મગફળી",
  જીરુ: "જીરું", ડુંગરી: "ડુંગળી", ડુગળી: "ડુંગળી", તુવર: "તુવેર",
}
export function priorityCrop(name: string) {
  const clean = searchCrop(name)
  const first = clean.split(/[\s(./-]/)[0]
  if (/^(કાળા|સફેદ|લાલ) તલ(?:\s|$)/.test(clean)) return "તલ"
  const crop = Object.hasOwn(canonical, first) ? canonical[first] : first
  return mainCrops.includes(crop) ? crop : ""
}
export function matchesCrop(name: string, translated: string, query: string) {
  const q = searchCrop(query)
  if (!q) return true
  const index = cropAliases.findIndex((names) => names.includes(q))
  const exact = index < 0 ? q : mainCrops[index]
  if (mainCrops.includes(exact)) return priorityCrop(name) === exact
  return searchCrop(name).includes(q) || searchCrop(translated).includes(q)
}
type Example = { market: string; row: Row }
export type CropIndex = Map<string, Map<string, Example[]>>
export type PriceLine = { crop: string; row?: Row; other?: string }

// Keep two different yards per date so that a local gap never points back to the selected yard.
export function indexPrices(days: Rates[], index: CropIndex = new Map()) {
  for (const d of days) {
    if (!index.has(d.date)) index.set(d.date, new Map())
    const prices = index.get(d.date)!
    for (const row of d.rows) {
      const crop = priorityCrop(row[0])
      if (!crop) continue
      const list = prices.get(crop) || []
      if (list.length === 2 || list.some((r) => r.market === d.market)) continue
      list.push({ market:d.market, row })
      prices.set(crop, list)
    }
  }
  return index
}
export function archiveIndex(quotes: Feed | null, history: Feed | null, direct: Rates[], checked: string) {
  const index: CropIndex = new Map()
  // Prefer the two direct market bulletins for a same-day example.
  for (const market of new Set([...Object.keys(yardLinks), ...markets])) {
    const days = mergeDays(market, stateRates(market, quotes, history, checked, true), direct)
    indexPrices(days, index)
  }
  return index
}
export function priceLines(day: Rates, index: CropIndex, latest?: CropIndex): PriceLine[] {
  const seen = new Map<string, Row>()
  const rest: PriceLine[] = []
  for (const row of day.rows) {
    const crop = priorityCrop(row[0])
    if (crop && !seen.has(crop)) seen.set(crop, row)
    else rest.push({crop, row})
  }
  const lines: PriceLine[] = mainCrops.map((crop) => {
    const local = seen.get(crop)
    if (local) return {crop, row:local}
    const find = (source?: CropIndex) => source?.get(day.date)?.get(crop)?.find((p) => p.market !== day.market)
    const example = find(latest) || find(index)
    return example ? {crop, row:example.row, other:example.market} : {crop}
  })
  return lines.concat(rest)
}
