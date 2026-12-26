export function jsonError(status: number, error: string): Response {
  return Response.json({ error }, { status })
}

export type JsonBodyResult =
  | { ok: true; body: unknown }
  | { ok: false }

export async function readJsonBody(request: Request): Promise<JsonBodyResult> {
  const text = await request.text()

  if (text.trim().length === 0) {
    return { ok: true, body: undefined }
  }

  try {
    return { ok: true, body: JSON.parse(text) as unknown }
  } catch {
    return { ok: false }
  }
}

export type LimitedJsonBodyResult =
  | { ok: true; body: unknown }
  | { ok: false; reason: "too_large" | "invalid" }

export async function readLimitedJsonBody(
  request: Request,
  maxBytes: number
): Promise<LimitedJsonBodyResult> {
  const contentLength = request.headers.get("content-length")

  if (contentLength !== null) {
    const declaredLength = Number(contentLength)
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return { ok: false, reason: "too_large" }
    }
  }

  if (!request.body) {
    return { ok: false, reason: "invalid" }
  }

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let totalBytes = 0

  try {
    while (true) {
      const { done, value } = await reader.read()

      if (done) {
        break
      }

      totalBytes += value.byteLength

      if (totalBytes > maxBytes) {
        await reader.cancel()
        return { ok: false, reason: "too_large" }
      }

      chunks.push(value)
    }
  } catch {
    return { ok: false, reason: "invalid" }
  }

  const bytes = new Uint8Array(totalBytes)
  let offset = 0

  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }

  let text: string

  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  } catch {
    return { ok: false, reason: "invalid" }
  }

  if (text.trim().length === 0) {
    return { ok: false, reason: "invalid" }
  }

  try {
    return { ok: true, body: JSON.parse(text) as unknown }
  } catch {
    return { ok: false, reason: "invalid" }
  }
}
