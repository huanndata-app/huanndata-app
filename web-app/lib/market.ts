export const sources = { જૂનાગઢ: "https://keshod.in/en/mandi/", રાજકોટ: "https://apmcrajkot.com/" }
export type Market = keyof typeof sources
export type Row = [string, number, number]
export type Rates = { market: Market; rows: Row[]; date: string; checked: string; snapshot: boolean }
export const reference: Record<Market, Row[]> = {
  જૂનાગઢ: [
    ["મગફળી જાડી", 1330, 1605],
    ["ઘઉં લોકવન", 520, 628],
    ["ચણા", 1200, 1451],
    ["જીરું", 4200, 4900],
    ["સોયાબીન", 1300, 1612],
    ["મગફળી જીણી", 1320, 1500],
    ["મગ", 1500, 1782],
    ["અડદ", 1500, 1920],
    ["ધાણા", 2000, 2400],
    ["તલ", 2500, 3048],
    ["તુવેર", 1700, 2150],
    ["બટેટા", 120, 200],
    ["ડુંગળી સૂકી", 100, 350],
    ["લસણ", 1200, 3200],
    ["ટમેટા", 500, 600],
  ],
  રાજકોટ: [
    ["કપાસ બી.ટી.", 1840, 2021],
    ["મગફળી જાડી", 1225, 1615],
    ["ઘઉં લોકવન", 555, 649],
    ["ચણા પીળા", 1200, 1470],
    ["જીરું", 4375, 4853],
    ["મગફળી જીણી", 1215, 1569],
    ["સોયાબીન", 1380, 1474],
    ["લસણ", 1045, 2050],
    ["મગ", 1325, 1845],
    ["તુવેર", 1234, 2070],
    ["ડુંગળી સૂકી", 105, 311],
    ["બટેટા", 71, 268],
    ["ટમેટા", 153, 326],
  ],
}
export function fallback(market: Market): Rates {
  return {
    market,
    rows: reference[market],
    date: market === "જૂનાગઢ" ? "2026-12-26" : "",
    checked: "2026-12-28",
    snapshot: true,
  }
}
const translate: Record<string, string> = {
  "Groundnut (bold)": "મગફળી જાડી",
  "Groundnut (small)": "મગફળી જીણી",
  "Wheat (Lokwan)": "ઘઉં લોકવન",
  "Wheat (Tukda)": "ઘઉં ટુકડા",
  "Gram (chana)": "ચણા",
  Cumin: "જીરું",
  Soybean: "સોયાબીન",
  "Tur (pigeon pea)": "તુવેર",
  Moong: "મગ",
  Urad: "અડદ",
  Sesame: "તલ",
  "Coriander seed": "ધાણા",
  Potato: "બટેટા",
  "Onion (dry)": "ડુંગળી સૂકી",
  Tomato: "ટમેટા",
  "Castor seed": "એરંડા",
  Garlic: "લસણ",
  "લસણ સુકુ": "લસણ",
  Cabbage: "કોબી",
  Cauliflower: "ફ્લાવર",
  Brinjal: "રીંગણ",
  Ginger: "આદુ",
  Lemon: "લીંબુ",
}
function clean(s: string) {
  return s
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;|&#xA0;/gi, " ")
    .replace(/&#8377;|₹|,/g, "")
    .replace(/\s+/g, " ")
    .trim()
}
export function parseRates(html: string, market: Market, checked: string): Rates | null {
  const rows: Row[] = []
  function add(k: string, a: string, b: string) {
    const min = Number(a),
      max = Number(b)
    if (k && k.length < 48 && min > 0 && min <= max && max < 99999 && !rows.some((r) => r[0] === k))
      rows.push([k, min, max])
  }
  let date = ""
  if (market === "જૂનાગઢ") {
    const d = clean(html).match(/Price date\s*:?\s*(\d{2})-(\d{2})-(\d{4})/i)
    if (!d) return null
    date = [d[3], d[2], d[1]].join("-")
    if (!Number.isFinite(Date.parse(date)) || date > checked || date < "2026-12-26") return null
    for (const tr of html.split(/<tr\b/i).slice(1, 120)) {
      const cells = Array.from(tr.split(/<\/tr>/i)[0].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi), (x) =>
        clean(x[1]),
      )
      if (cells.length >= 3)
        add(translate[cells[0]] || (/^[\u0a80-\u0aff ]+$/.test(cells[0]) ? cells[0] : ""), cells[1], cells[2])
    }
  } else {
    const flat = clean(html)
      .replace(/જીરૂ/g, "જીરું")
      .replace(/ડુંગળી સુકી/g, "ડુંગળી સૂકી")
    for (const [name] of reference[market]) {
      const pos = flat.indexOf(name)
      if (pos < 0) continue
      const match = flat.slice(pos + name.length, pos + name.length + 24).match(/^\s*(\d+)\s+(\d+)\b/)
      if (match) add(name, match[1], match[2])
    }
  }
  const rank = (key: string) => {
    const i = reference[market].findIndex((r) => r[0] === key)
    return i < 0 ? 99 : i
  }
  rows.sort((a, b) => rank(a[0]) - rank(b[0]))
  return rows.length >= 3 ? { market, rows, date, checked, snapshot: false } : null
}
