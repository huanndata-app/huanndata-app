"use client"
import { useState } from "react"
import {
  CloudSun,
  Sun,
  CloudRain,
  Cloud,
  CloudLightning,
  MapPin,
  ChevronDown,
  Droplets,
  Wind,
  CloudRainWind,
  RefreshCw,
  Star,
  Search,
  CalendarDays,
  Volume2,
  ChartNoAxesCombined,
  Calculator,
  MapPinned,
  ChevronRight,
  CloudMoon,
  Moon,
} from "lucide-react"
import { nice, money, sky, today, crops, type Book } from "../lib/farm"
import { sources, type Market, type Row } from "../lib/market"
import { useForecast, useMarket } from "../lib/useFarm"
export function CropIcon({ name, size = 44 }: { name: string; size?: number }) {
  const idx = crops.slice(0, 11).findIndex((n) => name.includes(n))
  const n = idx === -1 ? 11 : idx
  return (
    <span
      aria-hidden
      className="cropIcon"
      style={{
        width: size,
        height: size,
        backgroundPosition: ((n % 4) * 100) / 3 + "% " + Math.floor(n / 4) * 50 + "%",
      }}
    />
  )
}
export function Empty({
  title,
  body,
  children,
}: {
  title: string
  body: string
  children?: React.ReactNode
}) {
  return (
    <div className="empty">
      <CropIcon size={80} name="રોપો" />
      <h3>{title}</h3>
      <p>{body}</p>
      {children}
    </div>
  )
}
export function Screen({
  title,
  attr,
  children,
}: {
  title: string
  attr?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="screen">
      <div className="row sectionHeading">
        <h1>{title}</h1>
        {attr}
      </div>
      {children}
    </section>
  )
}
export function Speak({ text }: { text: string }) {
  return (
    <button className="circle" title="સાંભળો" aria-label="સાંભળો" onClick={() => speak(text)}>
      <Volume2 size={20} />
    </button>
  )
}
export function speak(text: string) {
  if (!window.speechSynthesis) {
    alert("આ ફોનમાં અવાજની સુવિધા ઉપલબ્ધ નથી.")
    return
  }
  speechSynthesis.cancel()
  const audio = new SpeechSynthesisUtterance(text)
  audio.lang = "gu-IN"
  audio.rate = 0.88
  const voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith("gu"))
  if (voice) audio.voice = voice
  audio.onerror = (e) => {
    if (!["interrupted", "canceled"].includes(e.error))
      alert("ગુજરાતી અવાજ ઉપલબ્ધ નથી. ફોનના ટેક્સ્ટ ટુ સ્પીચ સેટિંગ તપાસો.")
  }
  speechSynthesis.speak(audio)
}
function WeatherIcon({ code, night = false, size = 34 }: { code: number; night?: boolean; size?: number }) {
  const Pic =
    code > 90
      ? CloudLightning
      : code > 49
        ? CloudRain
        : code >= 3
          ? Cloud
          : night
            ? code === 0
              ? Moon
              : CloudMoon
            : code === 0
              ? Sun
              : CloudSun
  return <Pic color={code > 2 || night ? "#3980ab" : "#e99608"} size={size} strokeWidth={1.8} />
}
export function WeatherCard({
  city,
  full,
  open,
  change,
  feed,
  reload,
}: {
  city: string
  full?: boolean
  open: () => void
  change: () => void
  feed: ReturnType<typeof useForecast>
  reload: () => void
}) {
  const { weather: w, busy, old } = feed
  const backup = [
    ["2026-12-28", 26, 9, 0],
    ["2026-12-29", 28, 11, 3],
    ["2026-12-30", 29, 11, 0],
    ["2026-12-31", 30, 11, 2],
    ["2027-01-01", 32, 13, 1],
    ["2027-01-02", 29, 10, 2],
  ] as [string, number, number, number][]
  const days = w
    ? w.daily.time.map(
        (d, i) =>
          [
            d,
            Math.round(w.daily.temperature_2m_max[i]),
            Math.round(w.daily.temperature_2m_min[i]),
            w.daily.weather_code[i],
          ] as [string, number, number, number],
      )
    : city === "જૂનાગઢ"
      ? backup.filter((d) => d[0] >= today())
      : []
  const c = w?.current,
    first = days[0],
    night = c?.is_day === 0
  const desc = c ? sky(c.weather_code) : first ? sky(first[3]) : ""
  const pct = w?.daily.precipitation_probability_max[0]
  const summary =
    city +
    "માં " +
    desc +
    (c ? " તાપમાન " + Math.round(c.temperature_2m) + " ડિગ્રી. " : " ") +
    (first ? "મહત્તમ " + first[1] + " અને લઘુતમ " + first[2] + " ડિગ્રી." : "") +
    (pct != null ? "વરસાદની શક્યતા " + pct + " ટકા." : "")
  return (
    <div className="weatherstack">
      <section className={"panel weather " + (night ? "night" : "")}>
        <div className="row">
          <h2>
            <CloudSun />
            હવામાન
          </h2>
          {full ? (
            <button disabled={busy} className="circle" aria-label="ફરી તપાસો" onClick={reload}>
              <RefreshCw size={19} className={busy ? "spin" : ""} />
            </button>
          ) : (
            <button className="textbtn" onClick={open}>
              આગાહી જુઓ
              <ChevronRight />
            </button>
          )}
        </div>
        <button className="place" onClick={change}>
          <MapPin size={16} />
          {city}, ગુજરાત <ChevronDown size={15} />
        </button>
        <div className="weatherMain">
          {!!first ? (
            <div>
              <strong>{c ? Math.round(c.temperature_2m) + "°C" : first[1] + "° / " + first[2] + "°"}</strong>
              <p>{desc}</p>
              <small>
                {c
                  ? (old ? "સાચવેલું · " : "") +
                    "આજે " +
                    c.time.slice(11, 16) +
                    " · " +
                    first[1] +
                    "° / " +
                    first[2] +
                    "°"
                  : nice(first[0]) + " · સંગ્રહિત આગાહી"}
              </small>
            </div>
          ) : (
            <div>
              <h3>{busy ? "હવામાન તપાસી રહ્યા છીએ…" : "આગાહી મળી નથી"}</h3>
              {!busy && (
                <button className="textbtn" onClick={reload}>
                  <RefreshCw />
                  ફરી તપાસો
                </button>
              )}
            </div>
          )}
          <div className="scene" aria-hidden>
            <div className={"sunball " + (night ? "moonball" : "")} />
            <div className="cloudshape" />
            <div className="hills" />
            <div className="hill2" />
            <div className="hill3" />
          </div>
        </div>
        {c ? (
          <div className="weatherStats">
            {[
              [Droplets, "ભેજ", c.relative_humidity_2m + "%"],
              [Wind, "પવન", Math.round(c.wind_speed_10m) + " કિમી/ક"],
              [CloudRainWind, "વરસાદ", pct == null ? "—" : pct + "%"],
            ].map(([Icon, k, v]: any) => (
              <div key={k}>
                <Icon size={20} />
                <div>
                  <small>{k}</small>
                  <b>{v}</b>
                </div>
              </div>
            ))}
          </div>
        ) : days.length ? (
          <div className="weatherStats">
            {days.slice(1, 4).map((d) => (
              <div key={d[0]}>
                <WeatherIcon code={d[3]} size={23} />
                <div>
                  <small>{nice(d[0])}</small>
                  <b>
                    {d[1]}° / {d[2]}°
                  </b>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="weatherStats">
            <button onClick={change} className="textbtn">
              <MapPinned />
              બીજું શહેર પસંદ કરો
            </button>
          </div>
        )}
      </section>
      {full && (
        <section className="panel">
          <div className="row">
            <h2>
              <CalendarDays />
              દિવસવાર આગાહી
            </h2>
            {first && <Speak text={summary} />}
          </div>
          {days.map(([d, h, l, code], i) => (
            <div className="forecastLine" key={d}>
              <b>{i ? nice(d) : "આજે"}</b>
              <span>
                <WeatherIcon code={code} size={23} />
                {sky(code)}
              </span>
              <strong>
                {h}° / {l}°
              </strong>
              <small>
                {w && w.daily.precipitation_sum[i] != null ? w.daily.precipitation_sum[i] + " મિમી" : ""}
              </small>
            </div>
          ))}
          {!days.length && <p>હવામાનની નવી માહિતી માટે ઇન્ટરનેટ તપાસો.</p>}
          <p className="meta">
            {w ? (
              <a href="https://open-meteo.com/" rel="noreferrer" target="_blank">
                Open-Meteo · હવામાન માહિતી
              </a>
            ) : (
              "28 ડિસેમ્બર 2026ની જૂનાગઢની સંગ્રહિત આગાહી મર્યાદિત દિવસો માટે ઉપલબ્ધ છે."
            )}{" "}
            · સમય ભારત મુજબ
          </p>
        </section>
      )}
    </div>
  )
}
export function Mandi({
  book,
  full,
  open,
  save,
  feed,
  reload,
}: {
  book: Book
  full?: boolean
  open: () => void
  save: (p: Partial<Book>) => Promise<boolean>
  feed: ReturnType<typeof useMarket>
  reload: () => void
}) {
  const { rates: r, busy } = feed,
    [q, setQ] = useState(""),
    [fav, setFav] = useState(false),
    [unit, setUnit] = useState(20),
    [calc, setCalc] = useState<Row | null>(null),
    [kg, setKg] = useState("100")
  const star = (a: Row) => book.stars.includes(a[0])
  const rows = r.rows
    .filter((a) => !full || ((!fav || star(a)) && a[0].includes(q.trim())))
    .sort((a, b) => Number(star(b)) - Number(star(a)))
  const desc = r.date ? nice(r.date, true) : "ભાવની તારીખ આપેલી નથી"
  const who = (
    <label className="picker">
      <MapPin size={16} />
      <select
        aria-label="માર્કેટ યાર્ડ"
        value={book.market}
        onChange={(e) => {
          save({ market: e.target.value as Market })
          setCalc(null)
          setQ("")
        }}
      >
        <option>જૂનાગઢ</option>
        <option>રાજકોટ</option>
      </select>
      <ChevronDown size={14} />
    </label>
  )
  return (
    <div className="stack">
      <section className="panel rates">
        <div className="row">
          <h2>
            <ChartNoAxesCombined />
            બજાર ભાવ
          </h2>
          {full ? (
            <button disabled={busy} title="ભાવ ફરી તપાસો" className="circle" onClick={reload}>
              <RefreshCw size={19} className={busy ? "spin" : ""} />
            </button>
          ) : (
            <button className="textbtn" onClick={open}>
              બધા ભાવ
              <ChevronRight />
            </button>
          )}
        </div>
        <div className="marketInfo">
          {who}
          <small>
            {r.snapshot ? "સંગ્રહિત · " : ""}
            {desc}
          </small>
        </div>
        {full && (
          <div className="filters">
            <label className="search">
              <Search size={20} />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="પાક શોધો" />
            </label>
            <button className={"chip " + (fav ? "chosen" : "")} onClick={() => setFav(!fav)}>
              <Star size={18} fill={fav ? "currentColor" : "none"} />
              પસંદગી
            </button>
            <select aria-label="ભાવનું એકમ" value={unit} onChange={(e) => setUnit(+e.target.value)}>
              <option value="20">20 કિલો</option>
              <option value="100">100 કિલો</option>
              <option value="1">1 કિલો</option>
            </select>
          </div>
        )}
        <div className="rateLine tablehead">
          <span>પાક · {unit} કિલો</span>
          <span>ઓછો ભાવ</span>
          <span>વધુ ભાવ</span>
          {full && <span />}
        </div>
        {rows.slice(0, full ? rows.length : 3).map((a) => (
          <div className="rateLine" key={a[0]}>
            <button className="itemname" onClick={() => (full ? setCalc(a) : open())}>
              <CropIcon name={a[0]} size={full ? 42 : 38} />
              {a[0]}
            </button>
            <span>{money((a[1] * unit) / 20)}</span>
            <b>{money((a[2] * unit) / 20)}</b>
            {full && (
              <button
                className="circle"
                aria-label={a[0] + " પસંદ કરો"}
                aria-pressed={star(a)}
                onClick={() =>
                  save({ stars: star(a) ? book.stars.filter((n) => n !== a[0]) : [...book.stars, a[0]] })
                }
              >
                <Star size={18} color={star(a) ? "#b5780c" : "#708778"} fill={star(a) ? "#ffd65b" : "none"} />
              </button>
            )}
          </div>
        ))}
        {!rows.length && (
          <p className="meta">{fav ? "પાક પસંદ કરવા તારાનું ચિહ્ન દબાવો." : "આ નામના ભાવ મળ્યા નથી."}</p>
        )}
        {full && (
          <>
            <p className="meta">પાકનું નામ દબાવીને વેચાણની અંદાજિત રકમ ગણો. ભાવની ખાતરી યાર્ડમાં કરજો.</p>
            <p className="meta">
              <a target="_blank" rel="noreferrer" href={sources[r.market]}>
                {r.market === "જૂનાગઢ" ? "જૂનાગઢ APMC · Keshod.in" : "રાજકોટ APMC"}
              </a>{" "}
              · {r.snapshot ? "સાચવેલી માહિતી" : "સ્ત્રોત તપાસ્યો"} {nice(r.checked, true)}
            </p>
          </>
        )}
      </section>
      {full && calc && <CalculatorPanel calc={calc} kg={kg} setKg={setKg} close={() => setCalc(null)} />}
    </div>
  )
}
function CalculatorPanel({
  calc,
  kg,
  setKg,
  close,
}: {
  calc: Row
  kg: string
  setKg: (s: string) => void
  close: () => void
}) {
  return (
    <div className="scrim" onClick={close}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label="વેચાણ ગણતરી"
        className="sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <h2>
          <Calculator />
          {calc[0]}
        </h2>
        <label className="field">
          વજન (કિલો)
          <input type="number" min="0" value={kg} onChange={(e) => setKg(e.target.value)} />
        </label>
        <div className="callout">
          કુલ અંદાજિત વેચાણ
          <h2>
            {Number(kg) > 0
              ? money((calc[1] * +kg) / 20) + " – " + money((calc[2] * +kg) / 20)
              : "વજન દાખલ કરો"}
          </h2>
          ખર્ચની કપાત પહેલાં
        </div>
        <button onClick={close} className="primary wide">
          બંધ કરો
        </button>
      </section>
    </div>
  )
}
