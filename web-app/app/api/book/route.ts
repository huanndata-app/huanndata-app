import { env } from "cloudflare:workers"
import { schema, initial } from "../../../lib/farm"
import { z } from "zod"
const json = (obj: unknown, status = 200) =>
  Response.json(obj, { status, headers: { "Cache-Control": "private, no-store" } })
export async function GET(req: Request) {
  const owner = req.headers.get("oai-authenticated-user-id")
  if (!owner) return json({ error: "sign-in" }, 401)
  const row = await env.DB.prepare("SELECT payload, revision FROM farm_books WHERE owner_id=?")
    .bind(owner)
    .first<{ payload: string; revision: number }>()
  return json(row ? { book: JSON.parse(row.payload), rev: row.revision } : { book: initial, rev: 0 })
}
export async function PUT(req: Request) {
  const owner = req.headers.get("oai-authenticated-user-id")
  if (!owner) return json({ error: "sign-in" }, 401)
  if (
    req.headers.get("sec-fetch-site") === "cross-site" ||
    req.headers.get("x-farm-book") !== "1" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return json({ error: "origin" }, 403)
  const content = await req.text()
  if (new TextEncoder().encode(content).length > 850000) return json({ error: "size" }, 413)
  const checked = z
    .object({ book: schema, rev: z.number().int().nonnegative() })
    .safeParse(await new Response(content).json().catch(() => null))
  if (!checked.success) return json({ error: "invalid" }, 400)
  const { book, rev } = checked.data
  const data = JSON.stringify(book)
  const update =
    rev === 0
      ? env.DB.prepare("INSERT OR IGNORE INTO farm_books (owner_id,payload) VALUES (?,?)").bind(owner, data)
      : env.DB.prepare(
          "UPDATE farm_books SET payload=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE owner_id=? AND revision=?",
        ).bind(data, owner, rev)
  const result = await update.run()
  return result.meta.changes === 1 ? json({ rev: rev + 1 }) : json({ error: "conflict" }, 409)
}
