"use client"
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
import { crops, nice, today, uid, type Report, type Book } from "../lib/farm"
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
  const message = [
    "હું અન્નદાતા • પાક તપાસ",
    report.crop + " · " + nice(report.date, true),
    report.note,
    report.summary,
    "આ પ્રાથમિક નોંધ છે. કૃપા કરીને પાક જોઈને માર્ગદર્શન આપશો.",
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
        setInfo("આ બ્રાઉઝરમાં સીધો ફોટો મોકલી શકાતો નથી. ફોટો ડાઉનલોડ કરીને WhatsAppમાં જોડો.")
        return
      }
      await navigator.share({ text: message, ...(files.length ? { files } : {}) })
    } catch (e) {
      if ((e as Error).name !== "AbortError") setInfo("શેર થઈ શક્યું નથી. લખાણ કૉપી કરી શકો છો.")
    }
  }
  return (
    <div className="stack">
      <section className="panel report">
        <div className="row">
          <h2>
            <CropIcon name={report.crop} size={42} />
            {report.crop}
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
                <img src={p.url} alt={"પાક " + (i + 1)} />
                <Download size={17} />
              </a>
            ))}
          </div>
        )}
        {report.note && <p>{report.note}</p>}
        <div className="callout">{report.summary}</div>
        <p>{advice}</p>
      </section>
      <section className="panel">
        <h2>
          <MessageCircle />
          નિષ્ણાતને પૂછો
        </h2>
        <label className="field">
          WhatsApp સંપર્ક
          <select value={contact} onChange={(e) => setContact(e.target.value)}>
            <option value="">WhatsAppમાં પસંદ કરો</option>
            {book.contacts.map((c) => (
              <option key={c.id} value={c.phone}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <p className="meta">
          WhatsApp બટનથી ફક્ત લખાણ તૈયાર થશે. મોકલતાં પહેલાં નંબર અને વિગતો તપાસો.
          {images.length ? " ફોટા મોકલવા માટે ‘ફોટા સાથે શેર’ પસંદ કરો." : ""}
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
            {images.length ? "ફોટા સાથે શેર" : "શેર કરો"}
          </button>
          <button
            className="secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(message)
                setInfo("લખાણ કૉપી થયું")
              } catch {
                setInfo("લખાણ પસંદ કરીને કૉપી કરો.")
              }
            }}
          >
            <Copy />
            કૉપી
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
    setBusy("ફોટો તૈયાર થાય છે…")
    try {
      const photo = await preparePhoto(f)
      setPhotos((p) => p.map((im, i) => (i === slot ? photo : im)))
    } catch (e) {
      setProblem(
        e instanceof Error && e.message.includes("20 MB")
          ? e.message
          : "ફોટો ખૂલ્યો નથી. બીજો JPG અથવા PNG પસંદ કરો.",
      )
    } finally {
      setBusy("")
    }
  }
  async function run() {
    const first = photos[0] || photos[1] || photos[2]
    if (!first) {
      setProblem("પહેલાં એક ફોટો ઉમેરો.")
      return
    }
    const s = first.summary
    setProblem("")
    setBusy(ai && photos[0] ? "AI મોડેલ લોડ થઈ રહ્યું છે. એક મિનિટ લાગી શકે છે…" : "રિપોર્ટ તૈયાર થાય છે…")
    try {
      const result =
        ai && photos[0]
          ? await (phoneScan(first.url, supported[crop]) ?? analyze(first.url, crop, s))
          : photos[0]
            ? "ફક્ત ફોટાની નોંધ. AI તપાસ કરી નથી."
            : "AI તપાસ માટે પાનનો નજીકથી લીધેલો ફોટો જરૂરી છે."
      const summary =
        result +
        "\n\nફોટામાં લીલો રંગ " +
        s.green +
        "%, પીળો " +
        s.yellow +
        "% અને ભૂરો " +
        s.brown +
        "%. આ આંકડા આખા ફોટાના છે, રોગની ટકાવારી નથી."
      const next = { id: uid(), crop, note, summary, date: today() }
      setReport(next)
      window.scrollTo(0, 0)
    } catch {
      setProblem("તપાસ પૂરી થઈ નથી. AI વગર નોંધ તૈયાર કરી શકો છો.")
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
              રિપોર્ટ સાચવ્યો
            </button>
          ) : (
            <button className="primary" onClick={() => save({ reports: [report, ...book.reports] })}>
              <NotebookPen />
              રિપોર્ટ સાચવો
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
            ફરી સ્કેન કરો
          </button>
        </div>
        <small>માત્ર લખાણ સાચવાશે. પેજ છોડતાં ફોટા દૂર થશે.</small>
      </div>
    )
  return (
    <div className="scanLayout">
      <section className="panel">
        <h2>
          <Camera />
          પાકનો ફોટો
        </h2>
        <p className="meta">પાન પર કુદરતી પ્રકાશ પડતો હોય ત્યારે નજીકથી સ્પષ્ટ ફોટો લો.</p>
        <div className="tabs">
          {slots.map((k, i) => (
            <button key={k} disabled={!!busy} className={slot === i ? "on" : ""} onClick={() => setSlot(i)}>
              {photos[i] && <Check size={15} />}
              {k}
            </button>
          ))}
        </div>
        <div className="viewfinder">
          {photos[slot] ? (
            <>
              <img src={photos[slot]!.url} alt={slots[slot]} />
              <button
                disabled={!!busy}
                className="circle"
                aria-label="ફોટો કાઢો"
                onClick={() => setPhotos((p) => p.map((v, i) => (i === slot ? null : v)))}
              >
                <X />
              </button>
            </>
          ) : (
            <button disabled={!!busy} className="capture" onClick={() => camera.current?.click()}>
              <ScanLine size={68} strokeWidth={1.35} />
              <b>{slots[slot]}નો ફોટો લો</b>
              <small>અથવા ગેલેરીમાંથી પસંદ કરો</small>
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
            કૅમેરા
          </button>
          <button className="secondary" disabled={!!busy} onClick={() => gallery.current?.click()}>
            <ImagePlus />
            ગેલેરી
          </button>
        </div>
      </section>
      <section className="panel">
        <h2>
          <Leaf />
          પાકની વિગત
        </h2>
        <label className="field">
          પાક પસંદ કરો
          <select value={crop} disabled={!!busy} onChange={(e) => setCrop(e.target.value)}>
            {[...new Set([...book.crops.map((c) => c.name), ...crops])].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label className="field">
          શું સમસ્યા જણાય છે?{" "}
          <textarea
            rows={3}
            disabled={!!busy}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="જેમ કે, ત્રણ દિવસથી પાન પર પીળાં ટપકાં છે."
          />
        </label>
        <label className="checkLine">
          <input
            type="checkbox"
            checked={ai && !!supported[crop]}
            disabled={!!busy || !supported[crop]}
            onChange={(e) => setAI(e.target.checked)}
          />
          ફોન પર AI વડે પાન તપાસો
        </label>
        <p className="meta">
          {supported[crop]
            ? phone
              ? "AI ફોનમાં જ ચાલે છે. ઇન્ટરનેટ વગર પણ પાન તપાસી શકો છો. બધા રોગો સામેલ નથી."
              : "AI તપાસ માટે પહેલી વાર આશરે 30 MB ડાઉનલોડ થશે. બધા રોગો સામેલ નથી."
            : "આ પાક માટે AI ઉપલબ્ધ નથી. ફોટો અને વિગતો નિષ્ણાતને મોકલી શકો છો."}{" "}
          ફોટો ડેટાબેઝમાં સાચવાતો નથી.
        </p>
        {problem && (
          <p className="error" role="alert">
            {problem}
          </p>
        )}
        <button className="primary wide" disabled={!!busy} onClick={run}>
          {busy ? <LoaderCircle className="spin" /> : <ScanLine />}
          {busy || "રિપોર્ટ બનાવો"}
        </button>
        <button className="textbtn spaced" onClick={history}>
          <History />
          અગાઉના રિપોર્ટ
        </button>
      </section>
    </div>
  )
}
