import { z } from "zod";

export const RECEIPT_MAX_BYTES = 10 * 1024 * 1024;
export const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;

/** Credit exhaustion needs owner action, not an unchanged automatic retry. */
export function receiptFailureRecovery(code: string): "add_credits" | "retry_later" {
  return code === "payment_required" ? "add_credits" : "retry_later";
}

export function validateReceiptFile(file: { size: number; type: string }) {
  if (!RECEIPT_TYPES.some((type) => type === file.type)) {
    throw new Error("Selecione um comprovante em PDF, JPG, PNG ou WebP.");
  }
  if (file.size === 0 || file.size > RECEIPT_MAX_BYTES) {
    throw new Error("O comprovante deve ter até 10 MB e não pode estar vazio.");
  }
}

const paymentDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((date) => {
    const parsed = new Date(`${date}T00:00:00Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
  });

export const receiptResultSchema = z.object({
  status: z.enum(["paid", "scheduled", "not_a_payment"]),
  amount: z.number().finite().positive().nullable(),
  date: paymentDate.nullable(),
  recipient: z.string().trim().max(200).nullable(),
});

export type ReceiptDraft = {
  description: string;
  amount: number | null;
  date: string;
  status: "paid" | "scheduled";
};

export function receiptToDraft(input: unknown): ReceiptDraft {
  const receipt = receiptResultSchema.parse(input);
  if (receipt.status === "not_a_payment") {
    throw new Error(
      "Não foi identificado um pagamento ou agendamento. Selecione o comprovante de um pagamento realizado ou agendado.",
    );
  }
  return {
    description: receipt.recipient?.slice(0, 80) ?? "",
    amount: receipt.amount,
    date: receipt.date ?? "",
    status: receipt.status,
  };
}
