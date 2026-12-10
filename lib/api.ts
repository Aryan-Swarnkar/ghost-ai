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
