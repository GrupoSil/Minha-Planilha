import { createFileRoute } from "@tanstack/react-router";
import { sharedReceiptResponse } from "@/lib/shared-receipt";

export const Route = createFileRoute("/api/public/compartilhar-pix")({
  server: {
    handlers: {
      POST: ({ request }) => sharedReceiptResponse(request, () => fetch(new URL("/", request.url), {
        headers: { Accept: "text/html" },
        redirect: "manual",
      })),
    },
  },
});