"use client"
import { useState, useRef, useEffect } from "react"
import { initial, schema, today, weatherUrl, type Book, type Weather } from "./farm"
import { fallback, type Rates, type Market } from "./market"
type Status = "wait" | "server" | "local" | "saving" | "error" | "conflict"
const key = "annadata-private-local-v1"
export function useBook() {
  const [book, setBook] = useState(initial),
    [status, setStatus] = useState<Status>("wait")
  const rev = useRef(0),
    pending = useRef(false)
  useEffect(() => {
    let mounted = true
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
      alert("માહિતી અથવા નોંધોની મર્યાદા તપાસો.")
      return false
    }
    const next = parsed.data
    pending.current = true
    setStatus("saving")
    try {
      if (status === "local") {
        localStorage.setItem(key, JSON.stringify(next))
      } else {
        const response = await fetch("/api/book", {
          method: "PUT",
          headers: { "Content-Type": "application/json", "X-Farm-Book": "1" },
          body: JSON.stringify({ book: next, rev: rev.current }),
          signal: AbortSignal.timeout(14000),
        })
        if (response.status === 409) {
          setStatus("conflict")
          alert("બીજા ઉપકરણ પર ફેરફાર થયો છે. પેજ ફરી ખોલો.")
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
      alert("સાચવી શકાયું નથી. ઇન્ટરનેટ તપાસીને ફરી પ્રયત્ન કરો.")
      return false
    } finally {
      pending.current = false
    }
  }
  return { book, status, save }
}
export function useMarket(m: Market, nonce: number) {
  const [rates, setRates] = useState<Rates>(fallback(m)),
    [busy, setBusy] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const name = "prices-" + m
    let prior = fallback(m)
    try {
      const saved = JSON.parse(localStorage.getItem(name) || "null")
      if (saved?.market === m && saved.rows?.length) prior = { ...saved, snapshot: true }
    } catch {}
    setRates(prior)
    setBusy(true)
    fetch("/api/market?m=" + encodeURIComponent(m) + "&v=" + nonce, { signal: controller.signal })
      .then((r) => r.json() as Promise<Rates>)
      .then((d: Rates) => {
        if (!active || d.snapshot || d.market !== m || d.rows.length < 3 || d.date < prior.date) return
        setRates(d)
        localStorage.setItem(name, JSON.stringify(d))
      })
      .catch(() => {})
      .finally(() => {
        if (active) setBusy(false)
      })
    return () => {
      controller.abort()
      active = false
    }
  }, [m, nonce])
  return { rates: rates.market === m ? rates : fallback(m), busy }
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
      for (const url of ["/api/weather?city=" + encodeURIComponent(city) + "&v=" + nonce, weatherUrl(city)]) {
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
