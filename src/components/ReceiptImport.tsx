import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { FileUp, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { readPixReceipt } from "@/lib/receipt.functions";
import { validateReceiptFile, type ReceiptDraft } from "@/lib/receipt";

export function ReceiptImport({ onRead, sharedFile, onSharedConsumed }: {
  onRead: (draft: ReceiptDraft) => void;
  sharedFile?: File | null;
  onSharedConsumed?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const readReceipt = useServerFn(readPixReceipt);
  const processedFile = useRef<File | null>(null);

  useEffect(() => {
    if (!sharedFile || processedFile.current === sharedFile) return;
    processedFile.current = sharedFile;
    void importFile(sharedFile).finally(() => onSharedConsumed?.());
  }, [sharedFile]);

  async function importFile(file: File) {
    setReading(true);
    try {
      validateReceiptFile(file);
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result !== "string")
            return reject(new Error("Não foi possível abrir o arquivo."));
          resolve(reader.result.slice(reader.result.indexOf(",") + 1));
        };
        reader.onerror = () => reject(new Error("Não foi possível abrir o arquivo."));
        reader.readAsDataURL(file);
      });
      const draft = await readReceipt({ data: { base64, type: file.type } });
      onRead(draft);
      if (draft.amount === null || !draft.date)
        toast.warning("Alguns dados não puderam ser lidos. Preencha os campos que faltam.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Não foi possível importar o comprovante.",
      );
    } finally {
      setReading(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        className="hidden"
        aria-label="Comprovante de pagamento"
        accept="application/pdf,image/jpeg,image/png,image/webp"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file && !reading) void importFile(file);
        }}
      />
      <Button
        variant="outline"
        size="sm"
        disabled={reading}
        onClick={() => input.current?.click()}
        aria-label={reading ? "Lendo comprovante" : "Importar comprovante"}
        title="Importar comprovante de pagamento (PDF ou imagem, até 10 MB)"
      >
        {reading ? (
          <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" />
        ) : (
          <FileUp className="h-4 w-4" />
        )}
        <span className="hidden sm:inline">
          {reading ? "Lendo comprovante…" : "Importar comprovante"}
        </span>
        <span className="sm:hidden">{reading ? "Lendo…" : "Importar"}</span>
      </Button>
    </>
  );
}
