"use client"
import { phone } from "../lib/device"
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import {
  Home,
  Sprout,
  CloudSun,
  ChartNoAxesCombined,
  Camera,
  CalendarDays,
  Store,
  Bell,
  UserRound,
  ChevronDown,
  MapPin,
  Mic,
  Plus,
  ClipboardList,
  Phone,
  MessageCircle,
  Trash2,
  Pencil,
  Ellipsis,
  Wallet,
  ChevronRight,
  X,
  Send,
  History,
  Download,
  Info,
  Settings2,
  MapPinned,
  ShieldCheck,
  TriangleAlert,
  CheckCircle2,
  ChevronLeft,
} from "lucide-react"
import { places, sky, nice, money, crops, today, uid, type Book, type Crop, type Report } from "../lib/farm"
import { useBook, useForecast, useMarket } from "../lib/useFarm"
import { WeatherCard, Mandi, Empty, CropIcon, Screen, Speak } from "./Dashboard"
import Manage from "./Manage"
import Scanner, { ReportView } from "./Scanner"
const sections = {
  home: "હોમ",
  farm: "મારું ખેતર",
  market: "બજાર ભાવ",
  weather: "હવામાન",
  scan: "પાક સ્કેન કરો",
  tasks: "ખેતી કૅલેન્ડર",
  stores: "એગ્રો સ્ટોર",
  expenses: "જમા-ખર્ચ",
  reports: "મારા રિપોર્ટ",
  more: "વધુ",
  manage: "ખેતરનું સંચાલન",
  help: "ખેતી સહાયક",
}
type Page = keyof typeof sections
type Modal =
  | "crop"
  | "task"
  | "profile"
  | "store"
  | "expense"
  | "alerts"
  | "report"
  | "location"
  | "about"
  | null
const menu = [
  ["home", Home],
  ["farm", Sprout],
  ["market", ChartNoAxesCombined],
  ["weather", CloudSun],
  ["stores", Store],
] as const
const mobile = [
  ["home", Home],
  ["farm", Sprout],
  ["scan", Camera],
  ["market", ChartNoAxesCombined],
  ["more", Ellipsis],
] as const
const quick = [
  ["tasks", CalendarDays, "amber"],
  ["reports", ClipboardList, "blue"],
  ["expenses", Wallet, "violet"],
  ["stores", Store, "green"],
] as const
function ModalSheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    let dialog = ref.current!
    dialog.showModal()
    document.body.style.overflow = "hidden"
    return () => {
      dialog.close()
      document.body.style.overflow = ""
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="sheet"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = ref.current.getBoundingClientRect()
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
        }
      }}
    >
      <div className="row">
        <h2>{title}</h2>
        <button className="circle" aria-label="બંધ કરો" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}
const getLocation = (s: string) => Object.keys(places).find((city) => s.includes(city))
function itemDelete(onClick: () => void) {
  return (
    <button
      className="circle danger"
      title="કાઢી નાખો"
      onClick={() => {
        if (confirm("આ નોંધ કાઢી નાખવી છે?")) onClick()
      }}
    >
      <Trash2 size={18} />
    </button>
  )
}
function PlusBtn({ onClick, name = "ઉમેરો" }: { onClick: () => void; name?: string }) {
  return (
    <button className="primary compact" onClick={onClick}>
      <Plus />
      {name}
    </button>
  )
}
function PlaceInput({ book }: { book: Book }) {
  return (
    <label className="field">
      નજીકનું શહેર
      <select name="city" defaultValue={book.city}>
        {Object.keys(places).map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
    </label>
  )
}
function CropField({ book }: { book: Book }) {
  return (
    <label className="field">
      ખેતર અથવા પાક
      <select name="plot">
        <option value="">બધાં ખેતર</option>
        {book.crops.map((c) => (
          <option key={c.id} value={c.plot + " · " + c.name}>
            {c.plot} · {c.name}
          </option>
        ))}
      </select>
    </label>
  )
}
export default function Anndata() {
  const { book, save, status } = useBook()
  const [nav, setNav] = useState<Page>("home"),
    [modal, setModal] = useState<Modal>(null)
  const [chosenCrop, setChosenCrop] = useState("")
  const [editing, setEditing] = useState<Crop>(),
    [report, setReport] = useState<Report>(),
    [now, setNow] = useState("")
  const [nonce, setNonce] = useState(0),
    [filter, setFilter] = useState("બાકી"),
    [month, setMonth] = useState(""),
    [msg, setMsg] = useState("")
  const [question, setQuestion] = useState(""),
    [answer, setAnswer] = useState(""),
    [listening, setListening] = useState(false)
  const weather = useForecast(book.city, nonce),
    market = useMarket(book.market, nonce)
  const reload = () => setNonce((n) => n + 1)
  function go(page: Page, preset = "") {
    setChosenCrop(preset)
    setModal(null)
    if (location.hash !== "#" + page) location.hash = page
    setNav(page)
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    function change() {
      const p = location.hash.slice(1)
      setNav(Object.hasOwn(sections, p) ? (p as Page) : "home")
      setModal(null)
      window.scrollTo(0, 0)
    }
    change()
    setNow(today())
    window.addEventListener("hashchange", change)
    const timer = setInterval(() => {
      setNow(today())
      reload()
    }, 900000)
    return () => {
      clearInterval(timer)
      window.removeEventListener("hashchange", change)
    }
  }, [])
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(""), 2600)
    return () => clearTimeout(t)
  }, [msg])
  const ready = status === "local" || status === "server"
  const upcoming = book.tasks.filter((t) => !t.done).sort((a, b) => a.date.localeCompare(b.date))
  const due = upcoming.filter((t) => t.date <= now)
  const rain = weather.weather?.daily.precipitation_probability_max[0] ?? 0
  const count = due.length + (rain >= 60 ? 1 : 0)
  const mProps = { book, save, feed: market, reload, open: () => go("market") }
  const wProps = {
    city: book.city,
    feed: weather,
    change: () => setModal("location"),
    reload,
    open: () => go("weather"),
  }
  function addCrop(c?: Crop) {
    setEditing(c)
    setModal("crop")
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const v = (s: string) => String(data.get(s) || "").trim()
    const id = uid(),
      name = v("name"),
      date = v("date"),
      plot = v("plot"),
      note = v("note")
    let change: Partial<Book> = {}
    if (modal === "crop") {
      const c = { id: editing?.id || id, name, plot, date, area: Number(v("area")), unit: v("unit"), note }
      change = { crops: editing ? book.crops.map((a) => (a.id === editing.id ? c : a)) : [c, ...book.crops] }
    } else if (modal === "location" || modal === "profile") {
      change = { city: v("city"), ...(modal === "profile" ? { name } : {}) }
    } else if (modal === "task") {
      change = { tasks: [...book.tasks, { name, id, date, plot, done: false }] }
    } else if (modal === "expense") {
      change = {
        expenses: [
          { id, name, date, plot, cost: (v("side") === "જમા" ? 1 : -1) * Number(v("sum")) },
          ...book.expenses,
        ],
      }
    } else if (modal === "store") {
      change = { contacts: [{ id, name, phone: v("phone") }, ...book.contacts] }
    } else return
    if (await save(change)) {
      if (modal === "task") setFilter("બાકી")
      if (modal === "expense") setMonth("")
      setModal(null)
      setMsg("વિગતો સાચવી લીધી")
    }
  }
  function ask(q: string) {
    setQuestion(q)
    let a = ""
    const p = getLocation(q)
    if (p && p !== book.city && /વરસાદ|હવા|weather|તાપમાન/.test(q))
      a = "હવામાન પેજ પર શહેરનું નામ દબાવી " + p + " પસંદ કરો."
    else if (/ભાવ|બજાર|price|મંડી/.test(q)) {
      const n = crops.find((k) => q.includes(k))
      const rows = (market.latest?.rows || []).filter((r) => !n || r[0].includes(n)).slice(0, 3)
      a =
        book.market +
        " યાર્ડ. " +
        (market.latest?.date ? nice(market.latest.date, true) : "ભાવની તારીખ મળી નથી.") +
        " પ્રતિ 20 કિલો. " +
        (rows
          .map(([k, l, h]) => k + (h ? " " + l + " થી " + h : " પ્રચલિત ભાવ " + l) + " રૂપિયા")
          .join(". ") || "આ પાકની માહિતી મળી નથી.") +
        " વેચાણ પહેલાં યાર્ડમાં ખાતરી કરજો."
    } else if (/વરસાદ|હવા|weather|તાપમાન|છંટકાવ|પવન/.test(q)) {
      const w = weather.weather
      a = w
        ? book.city +
          "માં " +
          sky(w.current.weather_code) +
          ", " +
          Math.round(w.current.temperature_2m) +
          " ડિગ્રી. " +
          (w.daily.precipitation_probability_max[0] != null ? "આજે વરસાદની શક્યતા " + rain + " ટકા." : "")
        : "હાલ હવામાન મળ્યું નથી. હવામાન પેજ પર ફરી તપાસો."
      if (q.includes("છંટકાવ")) a += " છંટકાવ માટે લેબલ અને સ્થાનિક નિષ્ણાતની સલાહ લો."
    } else if (/કામ|યાદી|બાકી|કેલેન્ડર|કૅલેન્ડર/.test(q)) {
      a = upcoming.length
        ? "આગળનાં કામ. " +
          upcoming
            .slice(0, 4)
            .map((t) => t.name + " " + nice(t.date))
            .join(". ")
        : "તમારું કોઈ કામ બાકી નથી. ખેતી કૅલેન્ડરમાં કામ ઉમેરી શકો છો."
    } else if (/ખર્ચ|જમા|હિસાબ/.test(q)) a = "કુલ આવક " + money(income) + " અને કુલ ખર્ચ " + money(cost) + "."
    else if (/રોગ|પાન|દવા|સ્કેન|જીવાત/.test(q))
      a = "પાક સ્કેન ખોલો અને પાનનો નજીકથી ફોટો લો. રિપોર્ટ કૃષિ નિષ્ણાતને મોકલીને ખાતરી કરો."
    else if (/ખેતર|પાક|વાવ/.test(q))
      a = book.crops.length
        ? book.crops.map((c) => c.name + " " + c.area + " " + c.unit + " · " + c.plot).join(". ")
        : "મારું ખેતર વિભાગમાં તમારો પાક અને વાવણીની તારીખ ઉમેરો."
    else
      a =
        "હું બજાર ભાવ, હવામાન, કામ, સ્કેન, પાક અને હિસાબ વિશે જવાબ આપી શકું છું. નીચેનો કોઈ પ્રશ્ન પસંદ કરો."
    setAnswer(a)
  }
  useEffect(() => {
    if (!phone) return
    function heard(event: Event) {
      setListening(false)
      const text = (event as CustomEvent<string>).detail
      if (text) ask(text)
    }
    window.addEventListener("annadata-speech", heard)
    return () => window.removeEventListener("annadata-speech", heard)
  })
  function listen() {
    if (phone) {
      setListening(true)
      phone.listen()
      return
    }
    const win = window as any,
      Rec = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!Rec) {
      setAnswer("આ બ્રાઉઝરમાં અવાજથી પ્રશ્ન પૂછી શકાતો નથી. પ્રશ્ન લખો અથવા નીચે પસંદ કરો.")
      return
    }
    const rec = new Rec()
    rec.lang = "gu-IN"
    rec.interimResults = false
    rec.onresult = (e: any) => ask(e.results[0][0].transcript)
    rec.onerror = () => setAnswer("અવાજ મળ્યો નથી. માઇકની પરવાનગી તપાસો અથવા પ્રશ્ન લખો.")
    rec.onend = () => setListening(false)
    try {
      rec.start()
      setListening(true)
    } catch {
      setListening(false)
    }
  }
  const es = book.expenses.filter((e) => !month || e.date.startsWith(month))
  const sum = (arr: Book["expenses"]) => Math.round(arr.reduce((s, e) => s + e.cost, 0) * 100) / 100
  const income = sum(book.expenses.filter((e) => e.cost > 0)),
    cost = -sum(book.expenses.filter((e) => e.cost < 0))
  const tasks = book.tasks
    .filter((t) => filter === "બધાં" || t.done === (filter === "પૂરાં"))
    .sort((a, b) => a.date.localeCompare(b.date))
  function work(t: Book["tasks"][number]) {
    return (
      <div className="listLine" key={t.id}>
        <input
          aria-label={t.name + " પૂર્ણ"}
          type="checkbox"
          checked={t.done}
          onChange={() =>
            save({ tasks: book.tasks.map((x) => (t.id === x.id ? { ...x, done: !x.done } : x)) })
          }
        />
        <div className="grow">
          <b className={t.done ? "strike" : ""}>{t.name}</b>
          <small className={t.date < now && !t.done ? "error" : ""}>
            {nice(t.date, true)} {t.plot ? " · " + t.plot : ""}
          </small>
        </div>
        {itemDelete(() => save({ tasks: book.tasks.filter((a) => a.id !== t.id) }))}
      </div>
    )
  }
  function exportBook() {
    if (phone) return phone.backup(JSON.stringify(book, null, 2))
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([JSON.stringify(book, null, 2)], { type: "application/json" }))
    a.download = "annadata-" + now + ".json"
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 15000)
  }
  const titles = {
    profile: "મારી પ્રોફાઇલ",
    location: "હવામાનનું સ્થળ",
    crop: editing ? "પાકની વિગત સુધારો" : "પાક ઉમેરો",
    task: "નવું કામ ઉમેરો",
    expense: "હિસાબની નોંધ",
    store: "એગ્રો સંપર્ક ઉમેરો",
    alerts: "સૂચનાઓ",
    report: "પાકનો રિપોર્ટ",
    about: "માહિતી અને ગોપનીયતા",
  }
  const widgets = (
    <div className="quick">
      {quick.map(([p, I, c]) => (
        <button onClick={() => go(p)} key={p}>
          <span className={"tile " + c}>
            <I />
          </span>
          <span>{sections[p]}</span>
          <ChevronRight className="qchev" size={18} />
        </button>
      ))}
    </div>
  )
  return (
    <>
      <header>
        <div className="shell bar">
          <button onClick={() => go("home")} className="brand">
            <img src="/logo.png" alt="" />
            <span>હું અન્નદાતા</span>
          </button>
          <nav className="desktop">
            {menu.map(([p, I]) => (
              <button onClick={() => go(p)} key={p} className={nav === p ? "selected" : ""}>
                <I />
                {sections[p]}
              </button>
            ))}
          </nav>
          <div className="actions headIcons">
            <button onClick={() => setModal("alerts")} className="circle notify" aria-label="સૂચનાઓ">
              <Bell />
              {count > 0 && <em>{count}</em>}
            </button>
            <button aria-label="મારી પ્રોફાઇલ" className="circle avatar" onClick={() => setModal("profile")}>
              <UserRound />
            </button>
          </div>
        </div>
      </header>
      <main className="shell">
        {["error", "conflict"].includes(status) && (
          <div className="warning">
            <TriangleAlert size={20} />
            {status === "error"
              ? phone
                ? "ફોનમાં સાચવેલી નોંધો વાંચી શકાઈ નથી."
                : "ખાતાની માહિતી મળી નથી. ફરી સાઇન ઇન કરીને પેજ ખોલો."
              : "નવી માહિતી મેળવવા પેજ ફરી ખોલો."}
            <button className="textbtn" onClick={() => location.reload()}>
              ફરી ખોલો
            </button>
          </div>
        )}
        {nav !== "home" && (
          <button className="back" onClick={() => go("home")}>
            <ChevronLeft size={18} />
            હોમ
          </button>
        )}
        {nav === "home" && (
          <>
            <section className="hero">
              <div className="heroText">
                <button className="place" onClick={() => setModal("location")}>
                  <MapPin size={17} />
                  {book.city}, ગુજરાત
                  <ChevronDown size={16} />
                </button>
                <h1>નમસ્તે, {book.name || "ખેડૂતમિત્ર"}!</h1>
                <p>આજે તમારા પાકની તંદુરસ્તી તપાસો.</p>
                <div className="actions">
                  <button className="gold" onClick={() => go("scan")}>
                    <Camera />
                    પાક સ્કેન કરો
                  </button>
                  <button className="glass" onClick={() => go("help")}>
                    <Mic />
                    સહાયકને પૂછો
                  </button>
                </div>
              </div>
            </section>
            <div className="dashboard">
              <WeatherCard {...wProps} />
              <Mandi {...mProps} />
            </div>
            <div className="sectionHeading row">
              <h2>ખેતીનાં સાધનો</h2>
            </div>
            {widgets}
            <div className="row sectionHeading">
              <h2>મારું ખેતર</h2>
              <button className="textbtn" onClick={() => go("farm")}>
                બધા પાક
                <ChevronRight />
              </button>
            </div>
            <div className="homeCrops">
              {book.crops.slice(0, 2).map((c) => (
                <button className="panel" onClick={() => go("farm")} key={c.id}>
                  <CropIcon name={c.name} />
                  <div>
                    <b>{c.name}</b>
                    <small>
                      {c.plot} · {c.area} {c.unit}
                    </small>
                  </div>
                </button>
              ))}
              <button className="panel outline" onClick={() => addCrop()}>
                <Plus />
                પાક ઉમેરો
              </button>
            </div>
          </>
        )}
        {nav === "market" && (
          <section className="contained">
            <Mandi full {...mProps} />
          </section>
        )}
        {nav === "weather" && (
          <section className="contained">
            <WeatherCard full {...wProps} />
          </section>
        )}
        {nav === "scan" && (
          <Screen
            title="પાક સ્કેન કરો"
            attr={
              <button className="textbtn" onClick={() => go("reports")}>
                <History />
                રિપોર્ટ
              </button>
            }
          >
            <Scanner preset={chosenCrop} book={book} save={save} history={() => go("reports")} />
          </Screen>
        )}
        {nav === "farm" && (
          <Screen title="મારું ખેતર" attr={<PlusBtn onClick={() => addCrop()} name="પાક ઉમેરો" />}>
            {book.crops.length ? (
              <div className="gridCards">
                {book.crops.map((c) => (
                  <section className="panel farmCard" key={c.id}>
                    <div className="row">
                      <h2>
                        <CropIcon size={54} name={c.name} />
                        {c.name}
                      </h2>
                      <div className="actions">
                        <button title="સુધારો" className="circle" onClick={() => addCrop(c)}>
                          <Pencil size={17} />
                        </button>
                        {itemDelete(() => save({ crops: book.crops.filter((x) => x.id !== c.id) }))}
                      </div>
                    </div>
                    <h3>
                      {c.plot} · {c.area} {c.unit}
                    </h3>
                    <p>
                      વાવણી {nice(c.date, true)} ·{" "}
                      {Math.max(0, Math.round((Date.parse(now) - Date.parse(c.date)) / 86400000))} દિવસ
                    </p>
                    <p>{c.note}</p>
                    <button className="textbtn" onClick={() => go("scan", c.name)}>
                      <Camera />
                      તપાસ કરો
                    </button>
                  </section>
                ))}
              </div>
            ) : (
              <Empty
                title="તમારો પહેલો પાક ઉમેરો"
                body="ખેતરનું નામ, વાવણીની તારીખ અને વિસ્તાર એક જ જગ્યાએ સાચવો."
              >
                <PlusBtn onClick={() => addCrop()} name="પાક ઉમેરો" />
              </Empty>
            )}
            <div className="row sectionHeading">
              <h2>ખેતરની નોંધો</h2>
              <button className="textbtn" onClick={() => go("manage")}>
                <Settings2 />
                સંચાલન
              </button>
            </div>
            {widgets}
          </Screen>
        )}
        {nav === "tasks" && (
          <Screen title="ખેતી કૅલેન્ડર" attr={<PlusBtn name="કામ ઉમેરો" onClick={() => setModal("task")} />}>
            <div className="panel">
              <div className="tabs">
                {["બાકી", "પૂરાં", "બધાં"].map((t) => (
                  <button key={t} className={t === filter ? "on" : ""} onClick={() => setFilter(t)}>
                    {t}
                  </button>
                ))}
              </div>
              {tasks.length ? (
                tasks.map(work)
              ) : (
                <Empty
                  title="આ યાદી ખાલી છે"
                  body="સિંચાઈ, ખેતરની મુલાકાત કે લણણી માટે તારીખ સાથે યાદી બનાવો."
                >
                  <PlusBtn name="કામ ઉમેરો" onClick={() => setModal("task")} />
                </Empty>
              )}
            </div>
          </Screen>
        )}
        {nav === "expenses" && (
          <Screen title="જમા-ખર્ચ" attr={<PlusBtn name="નોંધ ઉમેરો" onClick={() => setModal("expense")} />}>
            <section className="panel">
              <div className="row">
                <h2>
                  <Wallet />
                  હિસાબ
                </h2>
                <select
                  className="month"
                  aria-label="મહિનો"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                >
                  <option value="">બધા મહિના</option>
                  {Array.from(new Set(book.expenses.map((e) => e.date.slice(0, 7))))
                    .sort()
                    .reverse()
                    .map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                </select>
              </div>
              <div className="ledger">
                {[
                  ["જમા", sum(es.filter((e) => e.cost > 0))],
                  ["ખર્ચ", -sum(es.filter((e) => e.cost < 0))],
                  ["ચોખ્ખી રકમ", sum(es)],
                ].map(([k, c]) => (
                  <div key={k}>
                    <small>{k}</small>
                    <h3>{money(Number(c) || 0)}</h3>
                  </div>
                ))}
              </div>
              {es.length ? (
                es
                  .slice()
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((e) => (
                    <div className="listLine" key={e.id}>
                      <div className="grow">
                        <b>{e.name}</b>
                        <small>
                          {nice(e.date, true)} · {e.plot || "બધાં ખેતર"}
                        </small>
                      </div>
                      <b className={e.cost < 0 ? "error" : "gain"}>{money(e.cost)}</b>
                      {itemDelete(() => save({ expenses: book.expenses.filter((i) => i.id !== e.id) }))}
                    </div>
                  ))
              ) : (
                <p className="meta">હજુ સુધી કોઈ જમા કે ખર્ચ નોંધાયો નથી.</p>
              )}
            </section>
          </Screen>
        )}
        {nav === "stores" && (
          <Screen
            title="એગ્રો સ્ટોર"
            attr={<PlusBtn name="સંપર્ક ઉમેરો" onClick={() => setModal("store")} />}
          >
            <section className="panel">
              <div className="row">
                <h2>
                  <Store />
                  મારા સંપર્કો
                </h2>
                <a
                  className="textbtn"
                  target="_blank"
                  rel="noreferrer"
                  href={
                    "https://www.google.com/maps/search/?api=1&query=" +
                    encodeURIComponent("agro stores " + book.city + " Gujarat")
                  }
                >
                  <MapPinned />
                  નકશામાં શોધો
                </a>
              </div>
              {book.contacts.length ? (
                book.contacts.map((c) => (
                  <div className="listLine" key={c.id}>
                    <div className="grow">
                      <b>{c.name}</b>
                      <small>{c.phone}</small>
                    </div>
                    <a className="circle" href={"tel:+91" + c.phone} aria-label="ફોન">
                      <Phone size={19} />
                    </a>
                    <a
                      className="circle"
                      href={"https://wa.me/91" + c.phone}
                      rel="noreferrer"
                      target="_blank"
                      aria-label="WhatsApp"
                    >
                      <MessageCircle size={20} />
                    </a>
                    {itemDelete(() => save({ contacts: book.contacts.filter((i) => i.id !== c.id) }))}
                  </div>
                ))
              ) : (
                <Empty
                  title="વિશ્વાસુ સંપર્ક સાચવો"
                  body="એગ્રો સ્ટોર અથવા કૃષિ નિષ્ણાતનો નંબર ઉમેરો, જેથી પાકનો રિપોર્ટ મોકલી શકો."
                >
                  <PlusBtn name="સંપર્ક ઉમેરો" onClick={() => setModal("store")} />
                </Empty>
              )}
            </section>
          </Screen>
        )}
        {nav === "reports" && (
          <Screen
            title="મારા રિપોર્ટ"
            attr={
              <button onClick={() => go("scan")} className="primary compact">
                <Camera />
                સ્કેન કરો
              </button>
            }
          >
            {book.reports.length ? (
              <div className="panel">
                {book.reports.map((r) => (
                  <div key={r.id} className="listLine">
                    <CropIcon name={r.crop} />
                    <button
                      className="grow"
                      onClick={() => {
                        setReport(r)
                        setModal("report")
                      }}
                    >
                      <b>
                        {r.crop} · {nice(r.date, true)}
                      </b>
                      <small>{r.summary.split("\n")[0]}</small>
                    </button>
                    {itemDelete(() => save({ reports: book.reports.filter((x) => x.id !== r.id) }))}
                  </div>
                ))}
              </div>
            ) : (
              <Empty
                title="હજી કોઈ રિપોર્ટ નથી"
                body="પાક સ્કેન કર્યા પછી રિપોર્ટ સાચવશો તો અહીં જોઈ શકશો."
              />
            )}
          </Screen>
        )}
        {nav === "help" && (
          <Screen title="ખેતી સહાયક">
            <div className="contained panel">
              <h2>
                <Mic />
                ગુજરાતીમાં પૂછો
              </h2>
              <p className="meta">
                હવામાન, બજાર ભાવ અને તમારી નોંધોમાંથી માહિતી મેળવો. અવાજ ઓળખવા માટે બ્રાઉઝર તેની વૉઇસ સેવા
                વાપરી શકે છે.
              </p>
              <form
                className="question"
                onSubmit={(e) => {
                  e.preventDefault()
                  ask(question)
                }}
              >
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="પ્રશ્ન અહીં લખો"
                  required
                />
                <button
                  type="button"
                  className="circle"
                  aria-label="બોલો"
                  onClick={listen}
                  disabled={listening}
                >
                  <Mic />
                </button>
                <button className="primary" aria-label="પૂછો">
                  <Send />
                </button>
              </form>
              {listening && <p role="status">બોલો, સાંભળું છું…</p>}
              {answer && (
                <div className="callout" aria-live="polite">
                  {answer}
                  <Speak text={answer} />
                </div>
              )}
              <div className="actions">
                {[
                  "મગફળીનો ભાવ કેટલો છે?",
                  "આજે વરસાદ આવશે?",
                  "કયાં કામ બાકી છે?",
                  "કુલ ખર્ચ કેટલો છે?",
                  "પાક કેવી રીતે સ્કેન કરું?",
                ].map((q) => (
                  <button className="chip" key={q} onClick={() => ask(q)}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </Screen>
        )}
        {nav === "manage" && (
          <Screen title="ખેતરનું સંચાલન">
            <Manage
              book={book}
              save={save}
              ready={ready}
              backup={exportBook}
              edit={() => setModal("profile")}
              tasks={() => go("tasks")}
            />
          </Screen>
        )}
        {nav === "more" && (
          <Screen title="વધુ">
            {widgets}
            <div className="panel more">
              {phone && (
                <button onClick={() => phone?.openWeb()}>
                  મારી ખાનગી વેબ એપ ખોલો
                  <ChevronRight />
                </button>
              )}
              {(["manage", "weather", "help", "scan", "farm", "market"] as Page[]).map((p) => (
                <button key={p} onClick={() => go(p)}>
                  {sections[p]}
                  <ChevronRight />
                </button>
              ))}
              <button onClick={() => setModal("profile")}>
                મારી પ્રોફાઇલ
                <ChevronRight />
              </button>
            </div>
          </Screen>
        )}
        <footer>
          <button className="textbtn" onClick={() => setModal("about")}>
            <ShieldCheck />
            માહિતી અને ગોપનીયતા
          </button>
          <small role="status">
            {status === "saving"
              ? "સાચવી રહ્યા છીએ…"
              : status === "local"
                ? "આ ઉપકરણ પર સંગ્રહ"
                : status === "server"
                  ? "ખાનગી એકાઉન્ટ"
                  : status === "wait"
                    ? "માહિતી મેળવી રહ્યા છીએ…"
                    : "સંગ્રહ ઉપલબ્ધ નથી"}
          </small>
        </footer>
      </main>
      <nav className="mobile">
        {mobile.map(([p, I]) => (
          <button
            onClick={() => go(p)}
            key={p}
            className={(p === "scan" ? "navscan " : "") + (nav === p ? "selected" : "")}
          >
            <span>
              <I />
            </span>
            {p === "scan" ? "સ્કેન" : sections[p]}
          </button>
        ))}
      </nav>
      {msg && (
        <div className="toast" role="status">
          <CheckCircle2 />
          {msg}
        </div>
      )}
      {modal && (
        <ModalSheet key={modal} title={titles[modal]} close={() => setModal(null)}>
          {modal === "alerts" ? (
            <div className="stack">
              {rain >= 60 && (
                <button className="callout" onClick={() => go("weather")}>
                  આજે વરસાદની શક્યતા {rain}%. આગાહી જુઓ.
                </button>
              )}
              {due.map(work)}
              {!count && <p>અત્યારે કોઈ સૂચના નથી. આજનાં અને બાકી રહી ગયેલાં કામ અહીં દેખાશે.</p>}
              <button className="secondary" onClick={() => go("tasks")}>
                <CalendarDays />
                ખેતી કૅલેન્ડર
              </button>
            </div>
          ) : modal === "report" && report ? (
            <ReportView book={book} report={report} />
          ) : modal === "about" ? (
            <div className="about">
              <p>
                {phone
                  ? "પાક, ખર્ચ, સંપર્કો, કામ અને રિપોર્ટ આ ફોનમાં જ સંગ્રહાય છે. વેબ એપ સાથે આપમેળે જોડાતા નથી. એપ કાઢતાં પહેલાં નોંધોનો બૅકઅપ લો."
                  : "આ તમારી ખાનગી “હું અન્નદાતા” એપ છે. ખેતર, હિસાબ, સંપર્કો, કામ અને સાચવેલા રિપોર્ટ તમારા ખાતા માટે અલગ સંગ્રહાય છે."}
              </p>
              <p>
                પાકના ફોટા ઉપકરણ પર જ તપાસવામાં આવે છે. AI માટે એપમાંથી Sarox Plangton મોડેલ અને તેના માટેનું
                સોફ્ટવેર લોડ થાય છે. પરિણામ ખોટું હોઈ શકે છે. દવા કે માત્રા નક્કી કરવા નિષ્ણાતને પૂછો.
              </p>
              <p>
                હવામાન માટે પસંદ કરેલા શહેરના અક્ષાંશ અને રેખાંશ Open-Meteoને મોકલાય છે. બજાર ભાવ રાજકોટ અને
                જૂનાગઢ APMC તેમજ data.gov.inના AGMARKNET સંગ્રહમાંથી મળે છે. ભાવની તારીખ તપાસો.
              </p>
              <p>
                શેરિંગ, કૉલ અને અવાજની સુવિધા તમારા ફોનની અલગ સેવાઓ દ્વારા ચાલે છે. એપમાં દેખાતી સૂચનાઓ ફોન
                બંધ હોય ત્યારે મોકલાતી નથી.
              </p>
              <button className="secondary" onClick={exportBook} disabled={!ready}>
                <Download />
                મારી નોંધો ડાઉનલોડ કરો
              </button>
            </div>
          ) : (
            <form onSubmit={submit}>
              {modal === "profile" && (
                <label className="field">
                  તમારું નામ
                  <input name="name" maxLength={35} defaultValue={book.name} placeholder="ખેડૂતમિત્ર" />
                </label>
              )}
              {(modal === "location" || modal === "profile") && <PlaceInput book={book} />}
              {modal === "crop" && (
                <>
                  <label className="field">
                    પાક
                    <select name="name" defaultValue={editing?.name}>
                      {crops.map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    ખેતરનું નામ
                    <input
                      name="plot"
                      maxLength={60}
                      defaultValue={editing?.plot}
                      placeholder="જેમ કે, વાડી"
                      required
                    />
                  </label>
                  <div className="pair">
                    <label className="field">
                      વિસ્તાર
                      <input
                        type="number"
                        min=".01"
                        max="100000"
                        step=".01"
                        name="area"
                        placeholder="2.5"
                        defaultValue={editing?.area}
                        required
                      />
                    </label>
                    <label className="field">
                      એકમ
                      <select name="unit" defaultValue={editing?.unit}>
                        {["વીઘા", "એકર", "હેક્ટર", "ગુંઠા"].map((k) => (
                          <option key={k}>{k}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className="field">
                    વાવણીની તારીખ
                    <input type="date" name="date" required defaultValue={editing?.date || now} max={now} />
                  </label>
                  <label className="field">
                    નોંધ
                    <textarea
                      name="note"
                      rows={2}
                      maxLength={500}
                      defaultValue={editing?.note}
                      placeholder="જાત, સિંચાઈ અથવા અન્ય માહિતી"
                    />
                  </label>
                </>
              )}
              {(modal === "task" || modal === "expense") && (
                <>
                  {modal === "expense" && (
                    <div className="pair">
                      <label className="field">
                        પ્રકાર
                        <select name="side">
                          <option>ખર્ચ</option>
                          <option>જમા</option>
                        </select>
                      </label>
                      <label className="field">
                        રકમ (₹)
                        <input name="sum" type="number" required min=".01" max="100000000" step=".01" />
                      </label>
                    </div>
                  )}
                  <label className="field">
                    {modal === "task" ? "કામ" : "વિગત"}
                    <input
                      name="name"
                      required
                      maxLength={65}
                      placeholder={modal === "task" ? "સિંચાઈ" : "જેમ કે, બિયારણ"}
                    />
                  </label>
                  <CropField book={book} />
                  <label className="field">
                    તારીખ
                    <input
                      type="date"
                      name="date"
                      required
                      defaultValue={now}
                      max={modal === "expense" ? now : undefined}
                    />
                  </label>
                </>
              )}
              {modal === "store" && (
                <>
                  <label className="field">
                    સ્ટોર અથવા નિષ્ણાતનું નામ
                    <input name="name" required maxLength={60} />
                  </label>
                  <label className="field">
                    મોબાઇલ નંબર (+91)
                    <input
                      name="phone"
                      type="tel"
                      inputMode="numeric"
                      title="10 અંકનો ભારતીય મોબાઇલ નંબર"
                      required
                      maxLength={10}
                      pattern="[6-9][0-9]{9}"
                      placeholder="10 અંક"
                    />
                  </label>
                </>
              )}
              <button disabled={!ready} className="primary wide">
                {status === "saving" ? "સાચવી રહ્યા છીએ…" : "સાચવો"}
              </button>
              {modal === "profile" && (
                <div className="more">
                  <button type="button" onClick={() => go("manage")}>
                    સામાન અને બૅકઅપ
                    <Settings2 />
                  </button>
                  <button type="button" onClick={() => go("help")}>
                    ખેતી સહાયક
                    <Mic />
                  </button>
                  <button type="button" onClick={() => setModal("about")}>
                    માહિતી અને ડેટા ડાઉનલોડ
                    <Info />
                  </button>
                </div>
              )}
            </form>
          )}
        </ModalSheet>
      )}
    </>
  )
}
