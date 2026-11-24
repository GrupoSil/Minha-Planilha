import { describe, expect, it } from "vitest";
import { sharedReceiptResponse, SHARED_RECEIPT_ELEMENT } from "./shared-receipt";

const shell = async () => new Response("<html><head></head><body>App</body></html>", { headers: { "Content-Type": "text/html" } });
function share(files: File[]) {
  const data = new FormData();
  for (const file of files) data.append("receipt", file);
  return new Request("https://app.example/api/public/compartilhar-pix", { method: "POST", body: data });
}
async function payload(response: Response) {
  const html = await response.text();
  const match = html.match(new RegExp(`id="${SHARED_RECEIPT_ELEMENT}">(.*?)</script>`));
  if (!match?.[1]) throw new Error("Missing payload");
  return JSON.parse(match[1]);
}
describe("Android shared receipts", () => {
  it("receives a bank PDF without requiring a saved folder or persisting it", async () => {
    const response = await sharedReceiptResponse(share([new File(["%PDF-1.4 test"], "pix.pdf", { type: "application/pdf" })]), shell);
    expect(response.headers.get("cache-control")).toBe("no-store, private");
    expect(await payload(response)).toEqual({ type: "application/pdf", base64: btoa("%PDF-1.4 test") });
  });
  it("also accepts a shared payment image", async () => {
    const response = await sharedReceiptResponse(share([new File(["image"], "pix.png", { type: "image/png" })]), shell);
    expect((await payload(response)).type).toBe("image/png");
  });
  it("requires exactly one receipt for one reviewed expense", async () => {
    const file = new File(["pdf"], "pix.pdf", { type: "application/pdf" });
    expect((await payload(await sharedReceiptResponse(share([file, file]), shell))).error).toBeTruthy();
    expect((await payload(await sharedReceiptResponse(share([]), shell))).error).toBeTruthy();
  });
  it("rejects nonreceipt file types", async () => {
    expect((await payload(await sharedReceiptResponse(share([new File(["html"], "file.html", { type: "text/html" })]), shell))).error).toBeTruthy();
  });
  it("rejects receipts larger than 10 MB", async () => {
    const file = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "pix.pdf", { type: "application/pdf" });
    expect((await payload(await sharedReceiptResponse(share([file]), shell))).error).toBeTruthy();
  });
});