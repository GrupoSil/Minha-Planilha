import { z } from "zod";
import { RECEIPT_MAX_BYTES, validateReceiptFile } from "./receipt";

export const SHARED_RECEIPT_ELEMENT = "shared-pix-receipt";
export const sharedReceiptSchema = z.union([
  z.object({ type: z.string(), base64: z.string().max(Math.ceil(RECEIPT_MAX_BYTES / 3) * 4).regex(/^[A-Za-z0-9+/]*={0,2}$/) }),
  z.object({ error: z.string().max(300) }),
]);

// Only caller-supplied bytes are reflected. This endpoint never reads account data,
// invokes AI, saves files, or writes transactions; extraction requires login later.
export async function sharedReceiptResponse(request: Request, loadShell: () => Promise<Response>) {
  let payload: z.infer<typeof sharedReceiptSchema>;
  try {
    if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) {
      throw new Error("Compartilhe um comprovante em PDF ou imagem.");
    }
    const reader = request.body?.getReader();
    if (!reader) throw new Error("Nenhum comprovante foi recebido.");
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const result = await reader.read();
      if (result.done) break;
      size += result.value.byteLength;
      if (size > RECEIPT_MAX_BYTES + 65536) {
        await reader.cancel();
        throw new Error("O comprovante deve ter até 10 MB.");
      }
      chunks.push(result.value);
    }
    const body = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
    const form = await new Response(body, { headers: { "content-type": request.headers.get("content-type") ?? "" } }).formData();
    const files = form.getAll("receipt");
    const file = files[0];
    if (files.length !== 1 || !file || typeof file === "string") {
      throw new Error("Compartilhe apenas um comprovante por vez.");
    }
    validateReceiptFile(file);
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    payload = { type: file.type, base64: btoa(binary) };
  } catch (error) {
    payload = { error: error instanceof Error ? error.message.slice(0, 300) : "Não foi possível receber o comprovante." };
  }
  const shell = await loadShell();
  if (!shell.ok || !shell.headers.get("content-type")?.includes("text/html")) {
    return new Response("Não foi possível abrir Minha Planilha Financeira. Abra o app e compartilhe novamente.", { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  const html = await shell.text();
  const json = JSON.stringify(payload).replace(/</g, "\\u003c");
  // Restore the app URL before its router boots; no receipt data in URLs or storage.
  const bridge = `<script type="application/json" id="${SHARED_RECEIPT_ELEMENT}">${json}</script><script>history.replaceState(null,"","/");</script>`;
  return new Response(html.replace("</head>", `${bridge}</head>`), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, private",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
    },
  });
}