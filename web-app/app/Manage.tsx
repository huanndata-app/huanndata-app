"use client"
import { tr } from "../lib/display"
import { phone } from "../lib/device"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { Download, Upload, Boxes, Plus, Trash2, CalendarDays, UserRound, FileText, Check } from "lucide-react"
import { schema, uid, type Book } from "../lib/farm"

type Props = {
  book: Book
  save: (p: Partial<Book>) => Promise<boolean>
  ready: boolean
  backup: () => void
  edit: () => void
  tasks: () => void
}
export default function Manage({ book, save, ready, backup, edit, tasks }: Props) {
  const field = useRef<HTMLInputElement>(null)
  const [info, setInfo] = useState("")
  useEffect(() => {
    if (!info) return
    const timer = setTimeout(() => setInfo(""), 3800)
    return () => clearTimeout(timer)
  }, [info])
  const [editing, setEditing] = useState("")
  const item = book.stock.find((s) => s.id === editing)
  async function stock(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget,
      data = new FormData(form)
    const record = {
      id: item?.id || uid(),
      name: String(data.get("name")).trim(),
      quantity: Number(data.get("quantity")),
      unit: String(data.get("unit")),
    }
    const next = item ? book.stock.map((s) => (s.id === editing ? record : s)) : [record, ...book.stock]
    if (await save({ stock: next })) {
      setEditing("")
      form.reset()
      setInfo(tr("જથ્થો સાચવ્યો."))
    }
  }
  async function restore(file?: File) {
    if (!file) return
    try {
      if (file.size > 3000000) throw Error()
      const next = schema.parse(JSON.parse(await file.text()))
      if (!confirm(tr("આ બૅકઅપથી હાલની બધી નોંધો બદલાશે. પહેલાં હાલની નકલ ડાઉનલોડ કરી રાખો. આગળ વધવું છે?")))
        return
      if (await save(next)) {
        setInfo(tr("બૅકઅપની નોંધો પાછી મેળવી લીધી."))
        setEditing("")
      }
    } catch {
      setInfo(tr("ફાઇલ વાંચી શકાઈ નથી. આ એપમાંથી લીધેલી JSON ફાઇલ પસંદ કરો."))
    } finally {
      if (field.current) field.current.value = ""
    }
  }
  return (
    <div className="stack contained">
      <section className="panel">
        <div className="row">
          <h2>
            <UserRound />
            {book.name || tr("મારું ખાતું")}
          </h2>
          <button className="textbtn" onClick={edit}>
            {tr("પ્રોફાઇલ સુધારો")}
          </button>
        </div>
        <div className="ledger">
          {[
            [tr("પાક"), book.crops.length],
            [tr("બાકી કામ"), book.tasks.filter((t) => !t.done).length],
            [tr("રિપોર્ટ"), book.reports.length],
            [tr("સંપર્ક"), book.contacts.length],
          ].map(([k, n]) => (
            <div key={k}>
              <small>{k}</small>
              <h3>{n}</h3>
            </div>
          ))}
        </div>
        <button className="textbtn" onClick={tasks}>
          <CalendarDays />
          {tr("કામ અને સૂચનાઓ ગોઠવો")}
        </button>
      </section>
      <section className="panel">
        <h2>
          <Boxes />
          {tr("ખેતરનો સામાન")}
        </h2>
        <p className="meta">{tr("બિયારણ, ખાતર અને સાધનોનો જથ્થો નોંધો. સુધારવા માટે વસ્તુનું નામ દબાવો.")}</p>
        {book.stock.map((s) => (
          <div key={s.id} className="listLine">
            <button className="grow" onClick={() => setEditing(s.id)}>
              <b>{s.name}</b>
              <small>
                {s.quantity} {tr(s.unit)}
              </small>
            </button>
            <button
              className="circle danger"
              title={tr("કાઢી નાખો")}
              onClick={() => {
                if (confirm(tr("આ વસ્તુ કાઢી નાખવી છે?")))
                  save({ stock: book.stock.filter((x) => x.id !== s.id) })
              }}
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
        <form key={item?.id || "new"} onSubmit={stock}>
          <label className="field">
            {tr("વસ્તુનું નામ")}
            <input
              required
              maxLength={60}
              name="name"
              defaultValue={item?.name}
              placeholder={tr("જેમ કે, ઘઉંનું બિયારણ")}
            />
          </label>
          <div className="pair">
            <label className="field">
              {tr("જથ્થો")}
              <input
                type="number"
                name="quantity"
                min="0"
                max="1000000"
                required
                step=".01"
                defaultValue={item?.quantity}
              />
            </label>
            <label className="field">
              {tr("એકમ")}
              <select name="unit" defaultValue={item?.unit}>
                {["કિલો", "ગ્રામ", "લીટર", "નંગ", "થેલી"].map((s) => (
                  <option key={s} value={s}>{tr(s)}</option>
                ))}
              </select>
            </label>
          </div>
          <button className="primary wide" disabled={!ready}>
            {item ? <Check /> : <Plus />}
            {item ? tr("જથ્થો સુધારો") : tr("વસ્તુ ઉમેરો")}
          </button>
          {item && (
            <button className="textbtn spaced" type="button" onClick={() => setEditing("")}>
              {tr("રદ કરો")}
            </button>
          )}
        </form>
      </section>
      <section className="panel">
        <h2>
          <FileText />
          {tr("મારી નોંધોનો બૅકઅપ")}
        </h2>
        {phone && (
          <p className="meta">
            {tr("નોંધો આ ફોનમાં જ રહે છે. વેબ એપની નોંધો લાવવા ત્યાંથી બૅકઅપ ડાઉનલોડ કરો અને અહીં “પાછી મેળવો” દબાવો. એપ કાઢતાં પહેલાં નકલ સાચવો.")}
          </p>
        )}
        <p className="meta">
          {tr("JSON ફાઇલમાં સંપર્કો અને હિસાબ સહિત બધી નોંધો હશે. તેને ખાનગી રાખો. ફોટા સામેલ નથી.")}
        </p>
        <div className="actions">
          <button className="secondary" disabled={!ready} onClick={backup}>
            <Download />
            {tr("નકલ ડાઉનલોડ કરો")}
          </button>
          <button disabled={!ready} className="secondary" onClick={() => field.current?.click()}>
            <Upload />
            {tr("પાછી મેળવો")}
          </button>
        </div>
        <input
          type="file"
          hidden
          accept=".json,application/json"
          ref={field}
          onChange={(e) => restore(e.target.files?.[0])}
        />
      </section>
      {info && (
        <button role="status" className="toast" onClick={() => setInfo("")}>
          {info}
        </button>
      )}
    </div>
  )
}
