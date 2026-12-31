"use client"
import { tr } from "./display"
import { useState, useRef, useMemo, useEffect } from "react"
import { initial, schema, today, weatherUrl, type Book, type Weather } from "./farm"
import { archiveIndex, type CropIndex, markets, mergeDays, stateRates, onDay, yardLinks, type Rates, type Market } from "./market"
import { phone, marketRequest } from "./device"
import quotes from "./quotes.json"
import history from "./history.json"
import direct from "./yard-prices.json"
type Status = "wait" | "server" | "local" | "saving" | "error" | "conflict"
const key = "annadata-private-local-v1"
export function useBook() {
  const [book, setBook] = useState(initial),
    [status, setStatus] = useState<Status>("wait")
  const rev = useRef(0),
    pending = useRef(false)
  useEffect(() => {
    let mounted = true
    if (phone) {
      try {
        const saved = schema.parse(JSON.parse(localStorage.getItem(key) || "null") || initial)
        const yard = phone.selectedMarket?.()
        setBook(yard && markets.includes(yard) ? { ...saved, market: yard } : saved)
        setStatus("local")
      } catch {
        setStatus("error")
      }
      return
    }
    fetch("/api/book", { cache: "no-store", signal: AbortSignal.timeout(11000) })
      .then(async (r) => {
        if (!mounted) return
        if (r.status === 401 && ["localhost", "127.0.0.1", "terminal.local"].includes(location.hostname)) {
          setBook(schema.parse(JSON.parse(localStorage.getItem(key) || "null") || initial))
          setStatus("local")
          return
        }
        if (!r.ok) throw Error()
        const data = (await r.json()) as { rev: number; book: Book }
        if (!mounted) return
        rev.current = data.rev
        setBook(schema.parse(data.book))
        setStatus("server")
      })
      .catch(() => {
        if (mounted) setStatus("error")
      })
    return () => {
      mounted = false
    }
  }, [])
  async function save(changes: Partial<Book>) {
    if (pending.current || !["local", "server"].includes(status)) return false
    const parsed = schema.safeParse({ ...book, ...changes })
    if (!parsed.success) {
      alert(tr("માહિતી અથવા નોંધોની મર્યાદા તપાસો."))
      return false
    }
    const next = parsed.data
    pending.current = true
    setStatus("saving")
    try {
      if (status === "local") {
        localStorage.setItem(key, JSON.stringify(next))
        if (phone && next.market !== book.market) phone.selectMarket?.(next.market)
      } else {
        const response = await fetch("/api/book", {
          method: "PUT",
          headers: { "Content-Type": "application/json", "X-Farm-Book": "1" },
          body: JSON.stringify({ book: next, rev: rev.current }),
          signal: AbortSignal.timeout(14000),
        })
        if (response.status === 409) {
          setStatus("conflict")
          alert(tr("બીજા ઉપકરણ પર ફેરફાર થયો છે. પેજ ફરી ખોલો."))
          return false
        }
        if (!response.ok) throw Error()
        rev.current = ((await response.json()) as { rev: number }).rev
      }
      setStatus(status)
      setBook(next)
      return true
    } catch {
      setStatus(status)
      alert(
        phone
          ? tr("ફોનમાં નોંધ સાચવી શકાઈ નથી. ખાલી જગ્યા તપાસો અને બૅકઅપ લો.")
          : tr("સાચવી શકાયું નથી. ઇન્ટરનેટ તપાસીને ફરી પ્રયત્ન કરો."),
      )
      return false
    } finally {
      pending.current = false
    }
  }
  return { book, status, save }
}
let savedExamples: CropIndex | undefined
export function localExamples() {
  return savedExamples ??= archiveIndex(quotes,history,direct as unknown as Rates[],"2026-12-29")
}
export function useMarket(m: Market, nonce: number) {
  const [date, setDate] = useState("")
  const seed = useMemo(
    () => mergeDays(m, stateRates(m, quotes, history, "2026-12-29", true), direct as unknown as Rates[]),
    [m],
  )
  const [store, setStore] = useState({ m, days: seed })
  const [loading, setLoading] = useState(true),
    [checking, setChecking] = useState(false)
  const days = store.m === m ? store.days : seed,
    key = "yard-v2-" + m
  function add(data: Rates[]) {
    setStore((prev) => ({ m, days: mergeDays(m, prev.m === m ? prev.days : seed, data) }))
  }
  useEffect(() => {
    const controller = new AbortController()
    let saved: Rates[] = []
    try {
      const stored = JSON.parse(localStorage.getItem(key) || "[]")
      if (Array.isArray(stored)) saved = stored.map((day) => ({ ...day, snapshot: true }))
    } catch {}
    setStore({ m, days: mergeDays(m, seed, saved) })
    setLoading(true)
    marketRequest(new URLSearchParams({ m, v: String(nonce) }), controller.signal)
      .then(async (r) => {
        if (!r.ok) return
        const latest = await r.json()
        if (!controller.signal.aborted && Array.isArray(latest)) add(latest)
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [m, nonce, seed])
  useEffect(() => {
    if (store.m === m)
      try {
        localStorage.setItem(key, JSON.stringify(store.days.slice(0, 35)))
      } catch {}
  }, [store, m])
  useEffect(() => {
    if (!Object.hasOwn(yardLinks, m)) {
      setChecking(false)
      return
    }
    const controller = new AbortController()
    setChecking(true)
    const now = today()
    const targets = date
      ? [date]
      : [0, 1, 2].map((i) => new Date(Date.parse(now) - i * 86400000).toISOString().slice(0, 10))
    async function read() {
      for (const day of targets) {
        if (controller.signal.aborted) return
        const q = new URLSearchParams({ m, date: day, v: String(nonce) })
        const response = await marketRequest(q, controller.signal)
        if (!response.ok) break
        const data = await response.json()
        if (Array.isArray(data) && data[0]?.date === day) {
          if (!controller.signal.aborted) add(data)
          break
        }
      }
    }
    read()
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setChecking(false)
      })
    return () => controller.abort()
  }, [m, date, nonce])
  return { days, latest: onDay(days, ""), rates: onDay(days, date), date, setDate, busy: loading || checking }
}
export function useForecast(city: string, nonce: number) {
  const [data, setData] = useState<{ weather: Weather; city: string; old: boolean } | null>(null),
    [busy, setBusy] = useState(true)
  useEffect(() => {
    let active = true
    const key = "weather-" + city
    setBusy(true)
    setData(null)
    try {
      const d = JSON.parse(localStorage.getItem(key) || "null")
      if (d?.daily?.time[0] === today()) setData({ weather: d, city, old: true })
    } catch {}
    async function read() {
      for (const url of phone
        ? [weatherUrl(city)]
        : ["/api/weather?city=" + encodeURIComponent(city) + "&v=" + nonce, weatherUrl(city)]) {
        try {
          const r = await fetch(url, { signal: AbortSignal.timeout(6800), referrerPolicy: "no-referrer" })
          if (!r.ok) continue
          const info = (await r.json()) as Weather
          if (!active) return
          if (
            !Number.isFinite(info.current.temperature_2m) ||
            info.daily.time[0] !== today() ||
            !info.daily.weather_code.length
          )
            continue
          setData({ weather: info, city, old: false })
          try {
            localStorage.setItem(key, JSON.stringify(info))
          } catch {}
          break
        } catch {}
      }
      if (active) setBusy(false)
    }
    read()
    return () => {
      active = false
    }
  }, [city, nonce])
  return { weather: data?.city === city ? data.weather : undefined, busy, old: data?.old }
}
