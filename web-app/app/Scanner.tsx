"use client"
import { tr, nice, reportText, noAI, manual } from "../lib/display"
import { phone, phoneScan } from "../lib/device"
import { useState, useRef } from "react"
import {
  Camera,
  ImagePlus,
  ScanLine,
  Leaf,
  LoaderCircle,
  X,
  Share2,
  MessageCircle,
  NotebookPen,
  Check,
  History,
  Download,
  Copy,
} from "lucide-react"
import { CropIcon, Speak } from "./Dashboard"
import { crops, today, uid, type Report, type Book } from "../lib/farm"
import { preparePhoto, analyze, advice, supported, type Photo } from "../lib/vision"

export function ReportView({
  report,
  photos = [],
  book,
}: {
  report: Report
  photos?: (Photo | null)[]
  book: Book
}) {
  const [contact, setContact] = useState("")
  const [info, setInfo] = useState("")
  const noteOnly = !supported[report.crop] || report.summary.startsWith(manual) || report.summary.startsWith("AI તપાસ માટે પાનનો")
  const summary = reportText(report.summary,!!supported[report.crop])
  const message = [
    noteOnly ? tr("હું અન્નદાતા")+" • "+tr("ફોટાની નોંધ") : tr("હું અન્નદાતા • પાક તપાસ"),
    tr(report.crop) + " · " + nice(report.date, true),
    report.note,
    summary,
    tr("આ પ્રાથમિક નોંધ છે. કૃપા કરીને પાક જોઈને માર્ગદર્શન આપશો."),
  ]
    .filter(Boolean)
    .join("\n")
  const images = photos.filter((p): p is Photo => !!p)
  async function share() {
    if (phone) return phone.share(message, JSON.stringify(images.map((p) => p.url)))
    const files = images.map((photo, i) => {
      const data = atob(photo.url.split(",")[1])
      return new File([Uint8Array.from(data, (c) => c.charCodeAt(0))], "pak-" + (i + 1) + ".jpg", {
        type: "image/jpeg",
      })
    })
    try {
      if (!navigator.share || (files.length && !navigator.canShare?.({ files }))) {
        setInfo(tr("આ બ્રાઉઝરમાં સીધો ફોટો મોકલી શકાતો નથી. ફોટો ડાઉનલોડ કરીને WhatsAppમાં જોડો."))
        return
      }
      await navigator.share({ text: message, ...(files.length ? { files } : {}) })
    } catch (e) {
      if ((e as Error).name !== "AbortError") setInfo(tr("શેર થઈ શક્યું નથી. લખાણ કૉપી કરી શકો છો."))
    }
  }
  return (
    <div className="stack">
      <section className="panel report">
        <div className="row">
          <h2>
            <CropIcon name={report.crop} size={42} />
            {tr(report.crop)}
          </h2>
          <Speak text={message} />
        </div>
        <small>{nice(report.date, true)}</small>
        {images.length > 0 && (
          <div className="thumbs">
            {images.map((p, i) => (
              <a
                key={i}
                href={p.url}
                onClick={(e) => {
                  if (phone) {
                    e.preventDefault()
                    phone.savePhoto(p.url)
                  }
                }}
                download={"pak-" + (i + 1) + ".jpg"}
              >
                <img src={p.url} alt={tr("પાક ") + (i + 1)} />
                <Download size={17} />
              </a>
            ))}
          </div>
        )}
        {report.note && <p>{report.note}</p>}
        <div className={noteOnly?"callout noteOnly":"callout"}>
          {noteOnly && <strong>{tr("AI તપાસ થઈ નથી")}</strong>}
          {summary}
        </div>
        {report.summary.includes("પાનમાં લાલાશ") && <p>{tr("પાનનો રંગ બદલાયો હોય તો કારણની ખાતરી માટે નજીકથી બીજો ફોટો લો અને નિષ્ણાતને બતાવો.")}</p>}
        {!noteOnly && <p>{tr(advice)}</p>}
      </section>
      <section className="panel">
        <h2>
          <MessageCircle />
          {tr("નિષ્ણાતને પૂછો")}
        </h2>
        <label className="field">
          {tr("WhatsApp સંપર્ક")}
          <select value={contact} onChange={(e) => setContact(e.target.value)}>
            <option value="">{tr("WhatsAppમાં પસંદ કરો")}</option>
            {book.contacts.map((c) => (
              <option key={c.id} value={c.phone}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <p className="meta">
          {tr("WhatsApp બટનથી ફક્ત લખાણ તૈયાર થશે. મોકલતાં પહેલાં નંબર અને વિગતો તપાસો.")}
          {images.length ? tr(" ફોટા મોકલવા માટે ‘ફોટા સાથે શેર’ પસંદ કરો.") : ""}
        </p>
        <div className="actions">
          <a
            className="primary"
            href={"https://wa.me/" + (contact ? "91" + contact : "") + "?text=" + encodeURIComponent(message)}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle />
            WhatsApp
          </a>
          <button className="secondary" onClick={share}>
            <Share2 />
            {images.length ? tr("ફોટા સાથે શેર") : tr("શેર કરો")}
          </button>
          <button
            className="secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(message)
                setInfo(tr("લખાણ કૉપી થયું"))
              } catch {
                setInfo(tr("લખાણ પસંદ કરીને કૉપી કરો."))
              }
            }}
          >
            <Copy />
            {tr("કૉપી")}
          </button>
        </div>
        {info && (
          <p role="status" className="meta">
            {info}
          </p>
        )}
      </section>
    </div>
  )
}
export default function Scanner({
  book,
  save,
  history,
  preset,
}: {
  preset: string
  book: Book
  save: (p: Partial<Book>) => Promise<boolean>
  history: () => void
}) {
  const [crop, setCrop] = useState(preset || book.crops[0]?.name || "મગફળી"),
    [slot, setSlot] = useState(0),
    [photos, setPhotos] = useState<(Photo | null)[]>([null, null, null]),
    [note, setNote] = useState(""),
    [report, setReport] = useState<Report | null>(null)
  const [busy, setBusy] = useState(""),
    [problem, setProblem] = useState(""),
    [ai, setAI] = useState(true)
  const camera = useRef<HTMLInputElement>(null),
    gallery = useRef<HTMLInputElement>(null)
  const slots = ["પાન", "આખો છોડ", "જીવાત"]
  async function take(f?: File) {
    if (!f) return
    setProblem("")
    setBusy(tr("ફોટો તૈયાર થાય છે…"))
    try {
      const photo = await preparePhoto(f)
      setPhotos((p) => p.map((im, i) => (i === slot ? photo : im)))
    } catch (e) {
      setProblem(
        e instanceof Error && e.message.includes("20 MB")
          ? tr(e.message)
          : tr("ફોટો ખૂલ્યો નથી. બીજો JPG અથવા PNG પસંદ કરો."),
      )
    } finally {
      setBusy("")
    }
  }
  async function run() {
    const first = photos[0] || photos[1] || photos[2]
    if (!first) {
      setProblem(tr("પહેલાં એક ફોટો ઉમેરો."))
      return
    }
    const check=ai && !!supported[crop]
    if(check && !photos[0]){
      window.scrollTo(0,0)
      setSlot(0)
      setProblem(tr("AI તપાસ માટે ‘પાન’માં પાનનો ફોટો ઉમેરો અથવા AI બંધ કરીને ફોટાની નોંધ બનાવો."))
      return
    }
    setProblem("")
    setBusy(tr(check ? "AI મોડેલ લોડ થઈ રહ્યું છે. એક મિનિટ લાગી શકે છે…" : "રિપોર્ટ તૈયાર થાય છે…"))
    try {
      const summary = check
        ? await (phoneScan(first.url, supported[crop]) ?? analyze(first.url, crop, first.summary))
        : supported[crop] ? manual : noAI
      const next = { id: uid(), crop, note, summary, date: today() }
      setReport(next)
      window.scrollTo(0, 0)
    } catch {
      setProblem(tr("તપાસ પૂરી થઈ નથી. AI વગર નોંધ તૈયાર કરી શકો છો."))
    } finally {
      setBusy("")
    }
  }
  if (report)
    return (
      <div className="contained stack">
        <ReportView report={report} photos={photos} book={book} />
        <div className="actions">
          {book.reports.some((x) => x.id === report.id) ? (
            <button className="secondary" onClick={history}>
              <Check />
              {tr(supported[crop] && ai ? "રિપોર્ટ સાચવ્યો":"ફોટાની નોંધ સાચવી")}
            </button>
          ) : (
            <button className="primary" onClick={() => save({ reports: [report, ...book.reports] })}>
              <NotebookPen />
              {tr(supported[crop] && ai ? "રિપોર્ટ સાચવો":"નોંધ સાચવો")}
            </button>
          )}
          <button
            className="secondary"
            onClick={() => {
              setReport(null)
              setPhotos([null, null, null])
              setNote("")
              setSlot(0)
            }}
          >
            <ScanLine />
            {tr("ફરી સ્કેન કરો")}
          </button>
        </div>
        <small>{tr("માત્ર લખાણ સાચવાશે. પેજ છોડતાં ફોટા દૂર થશે.")}</small>
      </div>
    )
  return (
    <div className="scanLayout">
      <section className="panel">
        <h2>
          <Camera />
          {tr("પાકનો ફોટો")}
        </h2>
        <label className="field">
          {tr("પાક પસંદ કરો")}
          <select value={crop} disabled={!!busy} onChange={(e) => {setCrop(e.target.value);setProblem("")}}>
            {[...new Set([...book.crops.map((c) => c.name), ...crops])].map((n) => (
              <option key={n} value={n}>{tr(n)}</option>
            ))}
          </select>
        </label>
        {["cotton","castor","onion","pearl_millet"].includes(supported[crop]) && ai &&
          <div className="callout" role="status">
            <strong>{tr("નવી પ્રાયોગિક તપાસ")} · {tr(crop)}</strong>
            <div>{tr("એક જ પાન મધ્યમાં રાખો. મેળ ન મળે અથવા પરિણામ અસ્પષ્ટ હોય તો બીજો ફોટો લો.")}</div>
          </div>}
        {!supported[crop] && <div role="status" className="callout noteOnly">
          <strong>{tr(crop)} · {tr("ફોટાની નોંધ")}</strong>
          {crop==="અન્ય" ? tr("પાકનું સાચું નામ પસંદ કરો. ‘અન્ય’ પરથી AI પાક કે રોગ ઓળખી શકતું નથી.") : tr(noAI)}
        </div>}
        <p className="meta">{tr(slot===0 && supported[crop] ? "પાન પર કુદરતી પ્રકાશ પડતો હોય ત્યારે નજીકથી સ્પષ્ટ ફોટો લો." : "આખો છોડ અને અસરગ્રસ્ત ભાગ સ્પષ્ટ દેખાય એવો ફોટો લો.")}</p>
        <div className="tabs">
          {slots.map((k, i) => (
            <button key={k} disabled={!!busy} className={slot === i ? "on" : ""} onClick={() => {setSlot(i);setProblem("")}}>
              {photos[i] && <Check size={15} />}
              {tr(k)}
            </button>
          ))}
        </div>
        {problem && photos.some(Boolean) && !photos[0] && <p className="error" role="alert">{problem}</p>}
        <div className="viewfinder">
          {photos[slot] ? (
            <>
              <img src={photos[slot]!.url} alt={tr(slots[slot])} />
              <button
                disabled={!!busy}
                className="circle"
                aria-label={tr("ફોટો કાઢો")}
                onClick={() => setPhotos((p) => p.map((v, i) => (i === slot ? null : v)))}
              >
                <X />
              </button>
            </>
          ) : (
            <button disabled={!!busy} className="capture" onClick={() => camera.current?.click()}>
              <ScanLine size={68} strokeWidth={1.35} />
              <b>{tr(["પાનનો ફોટો લો","આખા છોડનો ફોટો લો","જીવાતનો ફોટો લો"][slot])}</b>
              <small>{tr("અથવા ગેલેરીમાંથી પસંદ કરો")}</small>
            </button>
          )}
        </div>
        <input
          ref={camera}
          hidden
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            take(e.target.files?.[0])
            e.target.value = ""
          }}
        />
        <input
          ref={gallery}
          hidden
          type="file"
          accept="image/*"
          onChange={(e) => {
            take(e.target.files?.[0])
            e.target.value = ""
          }}
        />
        <div className="actions">
          <button className="secondary" disabled={!!busy} onClick={() => camera.current?.click()}>
            <Camera />
            {tr("કૅમેરા")}
          </button>
          <button className="secondary" disabled={!!busy} onClick={() => gallery.current?.click()}>
            <ImagePlus />
            {tr("ગેલેરી")}
          </button>
        </div>
      </section>
      <section className="panel">
        <h2>
          <Leaf />
          {tr("પાકની વિગત")}
        </h2>
        <label className="field">
          {tr("શું સમસ્યા જણાય છે?")}{" "}
          <textarea
            rows={3}
            disabled={!!busy}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={tr("જેમ કે, ત્રણ દિવસથી પાન પર પીળાં ટપકાં છે.")}
          />
        </label>
        {supported[crop] && <label className="checkLine">
          <input
            type="checkbox"
            checked={ai && !!supported[crop]}
            disabled={!!busy || !supported[crop]}
            onChange={(e) => {setAI(e.target.checked);setProblem("")}}
          />
          {tr("ફોન પર AI વડે પાન તપાસો")}
        </label>}
        <p className="meta">
          {supported[crop]
            ? phone
              ? tr("AI ફોનમાં જ ચાલે છે. ઇન્ટરનેટ વગર પણ પાન તપાસી શકો છો. બધા રોગો સામેલ નથી.")
              : tr("AI તપાસ માટે પહેલી વાર આશરે 30 MB ડાઉનલોડ થશે. બધા રોગો સામેલ નથી.")
            : null}{" "}
          {tr("ફોટો ડેટાબેઝમાં સાચવાતો નથી.")}
        </p>
        {problem && (!photos.some(Boolean) || photos[0]) && (
          <p className="error" role="alert">
            {problem}
          </p>
        )}
        <button className="primary wide" disabled={!!busy} onClick={run}>
          {busy ? <LoaderCircle className="spin" /> : <ScanLine />}
          {busy || tr(!supported[crop] || !ai ? "ફોટાની નોંધ બનાવો" : !photos[0] && photos.some(Boolean) ? "પાનનો ફોટો ઉમેરો" : "રિપોર્ટ બનાવો")}
        </button>
        <button className="textbtn spaced" onClick={history}>
          <History />
          {tr("અગાઉના રિપોર્ટ")}
        </button>
      </section>
    </div>
  )
}
