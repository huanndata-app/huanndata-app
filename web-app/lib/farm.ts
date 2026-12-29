import yards from "./yards.json" with { type: "json" }
import { z } from "zod"
export const places: Record<string, [number, number]> = {
  જૂનાગઢ: [21.5222, 70.4579],
  રાજકોટ: [22.3039, 70.8022],
  ગોંડલ: [21.961, 70.792],
  કેશોદ: [21.3, 70.25],
  અમરેલી: [21.6, 71.22],
  જેતપુર: [21.754, 70.62],
  વિસાવદર: [21.34, 70.75],
  ધોરાજી: [21.73, 70.45],
  ઉપલેટા: [21.74, 70.28],
  માણાવદર: [21.5, 70.14],
  જામનગર: [22.47, 70.06],
  પોરબંદર: [21.64, 69.61],
  મોરબી: [22.81, 70.83],
  "ગીર સોમનાથ": [20.91, 70.37],
  ભાવનગર: [21.76, 72.15],
  દ્વારકા: [22.24, 68.97],
  સુરેન્દ્રનગર: [22.73, 71.65],
  બોટાદ: [22.17, 71.67],
  ભુજ: [23.25, 69.67],
  અમદાવાદ: [23.02, 72.57],
  ગાંધીનગર: [23.22, 72.63],
  આણંદ: [22.56, 72.93],
  વડોદરા: [22.31, 73.18],
  સુરત: [21.17, 72.83],
  નવસારી: [20.95, 72.93],
  વલસાડ: [20.61, 72.93],
  પાલનપુર: [24.17, 72.43],
  મહેસાણા: [23.59, 72.37],
  પાટણ: [23.85, 72.13],
  ભરૂચ: [21.71, 72.99],
  હિંમતનગર: [23.6, 72.96],
  ગોધરા: [22.78, 73.61],
  દાહોદ: [22.83, 74.26],
  મોડાસા: [23.46, 73.3],
  નડિયાદ: [22.69, 72.86],
  રાજપીપળા: [21.87, 73.5],
  વ્યારા: [21.11, 73.39],
  "છોટા ઉદેપુર": [22.3, 74.01],
  આહવા: [20.76, 73.68],
}
export const crops = [
  "મગફળી",
  "ઘઉં",
  "કપાસ",
  "ચણા",
  "જીરું",
  "સોયાબીન",
  "ડુંગળી",
  "ટમેટા",
  "મકાઈ",
  "બટેટા",
  "લસણ",
  "બાજરી",
  "એરંડા",
  "મગ",
  "અડદ",
  "ધાણા",
  "તલ",
  "તુવેર",
  "મરચાં",
  "રીંગણ",
  "કેળાં",
  "દ્રાક્ષ",
  "ડાંગર",
  "શેરડી",
  "કેરી",
  "નાળિયેર",
  "લીંબુ",
  "કેપ્સિકમ",
  "અન્ય",
]
export const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" })
export const nice = (d: string, year = false) =>
  new Date(d + "T06:00:00Z").toLocaleDateString("gu-IN-u-nu-latn", {
    day: "numeric",
    month: "short",
    ...(year ? { year: "numeric" } : {}),
  })
export const money = (v: number) =>
  (v < 0 ? "−₹" : "₹") + Math.abs(v).toLocaleString("en-IN", { maximumFractionDigits: 2 })
export const uid = () => crypto.randomUUID()
const label = z.string().trim().min(1).max(80),
  note = z.string().trim().max(600),
  date = z.string().date(),
  phone = z.string().regex(/^[6-9][0-9]{9}$/)
const crop = z.object({
  id: label,
  name: label,
  plot: label,
  area: z.number().positive().max(100000),
  unit: label,
  date,
  note,
})
const task = z.object({ id: label, name: label, plot: z.string().max(100), date, done: z.boolean() })
const scan = z.object({ id: label, crop: label, date, summary: z.string().max(1800), note })
const contact = z.object({ id: label, name: label, phone })
const entry = z.object({
  id: label,
  date,
  name: label,
  cost: z.number().min(-1e9).max(1e9),
  plot: z.string().max(100),
})
export const schema = z.object({
  name: z.string().trim().max(35),
  city: label.refine((c) => Object.hasOwn(places, c)),
  market: label.refine((c) => Object.values(yards).includes(c)),
  crops: z.array(crop).max(150),
  tasks: z.array(task).max(600),
  reports: z.array(scan).max(150),
  contacts: z.array(contact).max(100),
  expenses: z.array(entry).max(700),
  stars: z.array(label).max(600),
  stock: z
    .array(z.object({ id: label, name: label, quantity: z.number().min(0).max(1000000), unit: label }))
    .max(300)
    .default([]),
})
export type Book = z.infer<typeof schema>
export type Report = Book["reports"][number]
export type Crop = Book["crops"][number]
export const initial: Book = {
  name: "",
  city: "જૂનાગઢ",
  market: "જૂનાગઢ",
  crops: [],
  tasks: [],
  reports: [],
  contacts: [],
  expenses: [],
  stars: [],
  stock: [],
}
export function weatherUrl(city: string) {
  const [latitude, longitude] = places[city]
  return (
    "https://api.open-meteo.com/v1/forecast?" +
    new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      timezone: "Asia/Kolkata",
      forecast_days: "7",
      current: "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,is_day",
      daily:
        "temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code,precipitation_sum",
    })
  )
}
export type Weather = {
  current: {
    temperature_2m: number
    relative_humidity_2m: number
    wind_speed_10m: number
    weather_code: number
    is_day: number
    time: string
  }
  daily: {
    time: string[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    weather_code: number[]
    precipitation_probability_max: number[]
    precipitation_sum: number[]
  }
}
export function sky(code: number) {
  return code === 0
    ? "સ્વચ્છ આકાશ"
    : code < 3
      ? "આંશિક વાદળછાયું"
      : code === 3
        ? "વાદળછાયું"
        : code <= 48
          ? "ધુમ્મસ"
          : code < 60
            ? "ઝરમર વરસાદ"
            : code < 70
              ? "વરસાદ"
              : code < 80
                ? "હિમવર્ષા"
                : code < 95
                  ? "વરસાદી ઝાપટાં"
                  : "ગાજવીજ સાથે વરસાદ"
}
