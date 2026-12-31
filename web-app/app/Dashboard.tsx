"use client"
import { tr, locale, nice } from "../lib/display"
import { phone, liveExamples } from "../lib/device"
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
import { money, sky, today, crops, type Book } from "../lib/farm"
import { markets, yardLinks, priceLines, matchesCrop, mainCrops, type Row } from "../lib/market"
import { useForecast, useMarket, localExamples } from "../lib/useFarm"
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
    <button className="circle" title={tr("સાંભળો")} aria-label={tr("સાંભળો")} onClick={() => speak(text)}>
      <Volume2 size={20} />
    </button>
  )
}
export function speak(text: string) {
  if (phone) return phone.speak(text)
  if (!window.speechSynthesis) {
    alert(tr("આ ફોનમાં અવાજની સુવિધા ઉપલબ્ધ નથી."))
    return
  }
  speechSynthesis.cancel()
  const audio = new SpeechSynthesisUtterance(text)
  audio.lang = locale()
  audio.rate = 0.88
  const voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith("gu"))
  if (voice) audio.voice = voice
  audio.onerror = (e) => {
    if (!["interrupted", "canceled"].includes(e.error))
      alert(tr("ગુજરાતી અવાજ ઉપલબ્ધ નથી. ફોનના ટેક્સ્ટ ટુ સ્પીચ સેટિંગ તપાસો."))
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
  const desc = tr(c ? sky(c.weather_code) : first ? sky(first[3]) : "")
  const pct = w?.daily.precipitation_probability_max[0]
  const summary =
    tr(city) + " · " +
    desc +
    (c ? tr(" તાપમાન ") + Math.round(c.temperature_2m) + tr(" ડિગ્રી. ") : " ") +
    (first ? tr("મહત્તમ ") + first[1] + tr(" અને લઘુતમ ") + first[2] + tr(" ડિગ્રી.") : "") +
    (pct != null ? tr("વરસાદની શક્યતા ") + pct + tr(" ટકા.") : "")
  return (
    <div className="weatherstack">
      <section className={"panel weather " + (night ? "night" : "")}>
        <div className="row">
          <h2>
            <CloudSun />
            {tr("હવામાન")}
          </h2>
          {full ? (
            <button disabled={busy} className="circle" aria-label={tr("ફરી તપાસો")} onClick={reload}>
              <RefreshCw size={19} className={busy ? "spin" : ""} />
            </button>
          ) : (
            <button className="textbtn" onClick={open}>
              {tr("આગાહી જુઓ")}
              <ChevronRight />
            </button>
          )}
        </div>
        <button className="place" onClick={change}>
          <MapPin size={16} />
          {tr(city)}{tr(", ગુજરાત")} <ChevronDown size={15} />
        </button>
        <div className="weatherMain">
          {!!first ? (
            <div>
              <strong>{c ? Math.round(c.temperature_2m) + "°C" : first[1] + "° / " + first[2] + "°"}</strong>
              <p>{desc}</p>
              <small>
                {c
                  ? (old ? tr("સાચવેલું · ") : "") +
                    tr("આજે ") +
                    c.time.slice(11, 16) +
                    " · " +
                    first[1] +
                    "° / " +
                    first[2] +
                    "°"
                  : nice(first[0]) + tr(" · સંગ્રહિત આગાહી")}
              </small>
            </div>
          ) : (
            <div>
              <h3>{busy ? tr("હવામાન તપાસી રહ્યા છીએ…") : tr("આગાહી મળી નથી")}</h3>
              {!busy && (
                <button className="textbtn" onClick={reload}>
                  <RefreshCw />
                  {tr("ફરી તપાસો")}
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
              [Droplets, tr("ભેજ"), c.relative_humidity_2m + "%"],
              [Wind, tr("પવન"), Math.round(c.wind_speed_10m) + tr(" કિમી/ક")],
              [CloudRainWind, tr("વરસાદ"), pct == null ? "—" : pct + "%"],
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
              {tr("બીજું શહેર પસંદ કરો")}
            </button>
          </div>
        )}
      </section>
      {full && (
        <section className="panel">
          <div className="row">
            <h2>
              <CalendarDays />
              {tr("દિવસવાર આગાહી")}
            </h2>
            {first && <Speak text={summary} />}
          </div>
          {days.map(([d, h, l, code], i) => (
            <div className="forecastLine" key={d}>
              <b>{i ? nice(d) : tr("આજે")}</b>
              <span>
                <WeatherIcon code={code} size={23} />
                {tr(sky(code))}
              </span>
              <strong>
                {h}° / {l}°
              </strong>
              <small>
                {w && w.daily.precipitation_sum[i] != null ? w.daily.precipitation_sum[i] + tr(" મિમી") : ""}
              </small>
            </div>
          ))}
          {!days.length && <p>{tr("હવામાનની નવી માહિતી માટે ઇન્ટરનેટ તપાસો.")}</p>}
          <p className="meta">
            {w ? (
              <a href="https://open-meteo.com/" rel="noreferrer" target="_blank">
                {tr("Open-Meteo · હવામાન માહિતી")}
              </a>
            ) : (
              tr("28 ડિસેમ્બર 2026ની જૂનાગઢની સંગ્રહિત આગાહી મર્યાદિત દિવસો માટે ઉપલબ્ધ છે.")
            )}{" "}
            {tr("· સમય ભારત મુજબ")}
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
  const { date, setDate, busy, days } = feed,
    r = full ? feed.rates : feed.latest,
    [q, setQ] = useState(""),
    [fav, setFav] = useState(false),
    [selected, setSelected] = useState(""),
    [kg, setKg] = useState("20")
  const calc = r?.rows.find((a) => a[0] === selected)
  const star = (a: Row) => book.stars.includes(a[0])
  const [localOnly,setLocalOnly] = useState(false)
  const lines = r ? priceLines(r,localExamples(),liveExamples).filter(({row,crop,other})=>{
    if (!full) return true
    if (localOnly && (other || !row)) return false
    if (fav && (other || !row || !star(row))) return false
    const name = row?.[0] || crop
    return matchesCrop(name,tr(name),q) || (!!crop && matchesCrop(crop,tr(crop),q))
  }) : []
  const rows = lines.flatMap(line=>line.row && !line.other ? [line.row] : [])
  const onlyModal = lines.length>0 && lines.every(line => line.row?.[2]===undefined)
  const alternate = lines.some(line=>line.other)
  function changeDay(day: string) {
    setDate(day)
    setSelected("")
  }
  const who = (
    <label className="picker">
      <MapPin size={17} />
      <select
        aria-label={tr("શહેર / માર્કેટ યાર્ડ")}
        value={book.market}
        onChange={(e) => {
          save({ market: e.target.value })
          setSelected("")
        }}
      >
        {markets.map((m) => (
          <option key={m} value={m}>{tr(m)}</option>
        ))}
      </select>
      <ChevronDown size={15} />
    </label>
  )
  return (
    <div className="stack">
      <section className="panel rates">
        <div className="row">
          <h2>
            <ChartNoAxesCombined />
            {tr("બજાર ભાવ")}
          </h2>
          {full ? (
            <button disabled={busy} title={tr("ભાવ ફરી તપાસો")} className="circle" onClick={reload}>
              <RefreshCw size={19} className={busy ? "spin" : ""} />
            </button>
          ) : (
            <button className="textbtn" onClick={open}>
              {tr("બધા ભાવ")}
              <ChevronRight />
            </button>
          )}
        </div>
        {full ? (
          <div className="yardSelect">
            <div>
              <span>{tr("શહેર / માર્કેટ યાર્ડ")}</span>
              {who}
            </div>
            <label>
              <span>{tr("ભાવની તારીખ")}</span>
              <input
                type="date"
                aria-label={tr("ભાવની તારીખ")}
                value={date || r?.date || ""}
                max={today()}
                onChange={(e) => changeDay(e.target.value)}
              />
            </label>
          </div>
        ) : (
          <div className="marketInfo">
            {who}
            <small>{r ? (r.snapshot ? tr("સંગ્રહિત · ") : "") + nice(r.date, true) : tr("ભાવ મળ્યા નથી")}</small>
          </div>
        )}
        {full && (
          <>
            <div className="yardDays" aria-label={tr("ઉપલબ્ધ તારીખો")}>
              <button className="chip" aria-pressed={!date} onClick={() => changeDay("")}>
                {tr("છેલ્લા ભાવ")}
              </button>
              {days.map((d) => (
                <button
                  key={d.date}
                  aria-label={nice(d.date, true)}
                  className="chip"
                  aria-pressed={date === d.date}
                  onClick={() => changeDay(d.date)}
                >
                  {nice(d.date)}
                </button>
              ))}
            </div>
            <div className="filters priceFilters">
              <label className="search">
                <Search size={20} />
                <input
                  aria-label={tr("પાક શોધો")}
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={tr("પાક શોધો")}
                />
              </label>
              <button
                className={"chip " + (fav ? "chosen" : "")}
                aria-pressed={fav}
                onClick={() => setFav(!fav)}
              >
                <Star size={18} fill={fav ? "currentColor" : "none"} />
                {tr("પસંદગી")}
              </button>
            </div>
            <div className="yardScope">
              <b>{tr("મુખ્ય પાક પહેલાં")}</b>
              <label><input type="checkbox" checked={localOnly} onChange={e=>setLocalOnly(e.target.checked)} /> {tr("ફક્ત આ યાર્ડ")}</label>
            </div>
            <div className="priceSummary" aria-live="polite">
              <b>{tr("પ્રતિ 20 કિલો")}</b>
              {r && (
                <span>
                  {nice(r.date, true)} · {rows.length} {tr("ભાવ")}{r.snapshot ? tr(" · સંગ્રહિત") : ""}
                </span>
              )}
            </div>
          </>
        )}
        {alternate && <p className="yardHint">{tr("અહીં ભાવ ન મળે તો એ જ તારીખના બીજા યાર્ડનું નામ અને ભાવ અલગ બતાવ્યા છે.")}</p>}
        {!!lines.length && (
          <div className="rateLine tablehead">
            <span>{full ? tr("પાક / જાત") : tr("પાક · 20 કિલો")}</span>
            {onlyModal ? (
              <span className="modalRate">{tr("પ્રચલિત ભાવ")}</span>
            ) : (
              <>
                <span>{tr("ઓછો ભાવ")}</span>
                <span>{tr("વધુ ભાવ")}</span>
              </>
            )}
            {full && <span />}
          </div>
        )}
        {lines.slice(0, full ? lines.length : mainCrops.length).map(({row:a,other,crop}) => {
          if (!a || other) return (
            <div key={"else-"+crop} className="priorityElse">
              <div><b>{tr(crop)}</b>
                {other && a && <small>{tr("બીજું યાર્ડ")} · {tr(other)}{a[0]!==crop ? " · "+tr(a[0]) : ""}</small>}
              </div>
              <div>{!a ? <small>{tr("આ તારીખે ભાવ નથી")}</small> :
                <><b>{money(a[1])}{a[2]!==undefined && " – "+money(a[2])}</b>
                <small>{a[2]===undefined ? tr("પ્રચલિત ભાવ")+" · " : ""}{nice(r!.date,true)}</small></>}
              </div>
            </div>
          )
          return (
          <div className="rateLine" key={a[0]}>
            <button
              className="itemname"
              onClick={() => {
                if (!full) return open()
                setKg("20")
                setSelected(a[0])
              }}
            >
              <CropIcon name={a[0]} size={full ? 42 : 38} />
              {tr(a[0])}
            </button>
            {a[2] === undefined ? (
              <b className="modalRate">
                {!onlyModal && <small>{tr("પ્રચલિત")} </small>}
                {money(a[1])}
              </b>
            ) : (
              <>
                <span>{money(a[1])}</span>
                <b>{money(a[2])}</b>
              </>
            )}
            {full && (
              <button
                className="circle"
                aria-label={tr(a[0]) + tr(" પસંદ કરો")}
                aria-pressed={star(a)}
                onClick={() =>
                  save({ stars: star(a) ? book.stars.filter((n) => n !== a[0]) : [...book.stars, a[0]] })
                }
              >
                <Star size={18} color={star(a) ? "#b5780c" : "#708778"} fill={star(a) ? "#ffd65b" : "none"} />
              </button>
            )}
          </div>
        )})}
        {!lines.length && (
          <div className="priceEmpty">
            {r ? (
              <>
                <p>{fav ? tr("પસંદ કરેલા પાકના ભાવ મળ્યા નથી.") : tr("આ નામના પાકનો ભાવ મળ્યો નથી.")}</p>
                <button
                  className="textbtn"
                  onClick={() => {
                    setLocalOnly(false)
                    setFav(false)
                    setQ("")
                  }}
                >
                  {tr("બધા પાક બતાવો")}
                </button>
              </>
            ) : busy ? (
              <p>{tr("ભાવ તપાસી રહ્યા છીએ…")}</p>
            ) : (
              <>
                <p>
                  {tr(book.market)} · {date ? nice(date, true) + " · " : ""}{tr("ભાવ ઉપલબ્ધ નથી.")}
                </p>
                {full && feed.latest && (
                  <button className="textbtn" onClick={() => changeDay("")}>
                    {tr("બધા ભાવ")} · {nice(feed.latest.date, true)}
                  </button>
                )}
              </>
            )}
          </div>
        )}
        {full && r && (
          <>
            {rows.some((a) => a[2] === undefined) && (
              <p className="meta">
                {tr("પ્રચલિત ભાવ એટલે જે ભાવે સૌથી વધુ સોદા થયા. આ નોંધો માટે ઓછો અને વધુ ભાવ મળ્યો નથી.")}
              </p>
            )}
            <p className="meta">{tr("વેચાણની રકમ ગણવા પાકનું નામ દબાવો. સોદા પહેલાં યાર્ડમાં ભાવની ખાતરી કરો.")}</p>
            <p className="meta">
              {r.source === "yard" ? (
                <a target="_blank" rel="noreferrer" href={yardLinks[r.market]}>
                  {tr(r.market)} APMC
                </a>
              ) : (
                <>
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href="https://www.data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi"
                  >
                    AGMARKNET · data.gov.in
                  </a>
                  {" · "}
                  <a href="https://github.com/vivekg7/mandi/tree/data" target="_blank" rel="noreferrer">
                    Mandi
                  </a>
                </>
              )}
              {" · "}
              {r.snapshot ? tr("સંગ્રહિત") : tr("તપાસ્યું")} {nice(r.checked, true)}
            </p>
          </>
        )}
      </section>
      {full && calc && <CalculatorPanel calc={calc} kg={kg} setKg={setKg} close={() => setSelected("")} />}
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
        aria-label={tr("વેચાણ ગણતરી")}
        className="sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <h2>
          <Calculator />
          {tr(calc[0])}
        </h2>
        <label className="field">
          {tr("વજન (કિલો)")}
          <input type="number" min="0" value={kg} onChange={(e) => setKg(e.target.value)} />
        </label>
        <div className="callout">
          {tr("કુલ અંદાજિત વેચાણ")} {calc[2] === undefined ? tr(" · પ્રચલિત ભાવ મુજબ") : ""}
          <h2>
            {Number(kg) > 0
              ? money((calc[1] * +kg) / 20) +
                (calc[2] === undefined ? "" : " – " + money((calc[2] * +kg) / 20))
              : tr("વજન દાખલ કરો")}
          </h2>
          {tr("ખર્ચની કપાત પહેલાં")}
        </div>
        <button onClick={close} className="primary wide">
          {tr("બંધ કરો")}
        </button>
      </section>
    </div>
  )
}
