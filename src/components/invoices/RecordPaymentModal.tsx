"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/lib/trpc";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";

const recordPaymentSchema = z.object({
  amount: z.number().positive("Amount must be greater than 0"),
  paymentMethod: z.string().min(1, "Payment method is required"),
  notes: z.string().max(500).optional(),
});

type RecordPaymentForm = z.infer<typeof recordPaymentSchema>;

interface RecordPaymentModalProps {
  invoiceId: string;
  amountDue: number;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function RecordPaymentModal({
  invoiceId,
  amountDue,
  open,
  onClose,
  onSuccess,
}: RecordPaymentModalProps) {
  const utils = api.useUtils();
  const form = useForm<RecordPaymentForm>({
    resolver: zodResolver(recordPaymentSchema),
    defaultValues: {
      amount: amountDue,
      paymentMethod: "CARD",
      notes: "",
    },
  });

  const recordPaymentMutation = api.invoice.recordPayment.useMutation({
    onSuccess: () => {
      toast.success("Payment recorded");
      utils.invoice.getById.invalidate({ id: invoiceId });
      form.reset();
      onClose();
      onSuccess?.();
    },
    onError: (err) => toast.error(err.message),
  });

  function onSubmit(values: RecordPaymentForm) {
    const data = {
      invoiceId,
      amount: values.amount,
      paymentMethod: values.paymentMethod,
      notes: values.notes || undefined,
    };

    recordPaymentMutation.mutate(data as any);
  }

  const isPending = recordPaymentMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Record Payment</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Amount Due Info */}
          <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
            <p className="text-sm text-gray-600">Amount Due</p>
            <p className="text-2xl font-bold text-blue-700">
              ${amountDue.toFixed(2)}
            </p>
          </div>

          {/* Amount */}
          <div className="space-y-2">
            <Label htmlFor="amount">Amount Paid *</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0"
              {...form.register("amount", { valueAsNumber: true })}
              defaultValue={amountDue}
            />
            {form.formState.errors.amount && (
              <p className="text-sm text-red-500">
                {form.formState.errors.amount.message}
              </p>
            )}
          </div>

          {/* Payment Method */}
          <div className="space-y-2">
            <Label>Payment Method *</Label>
            <Select
              value={form.watch("paymentMethod") || ""}
              onValueChange={(val) => form.setValue("paymentMethod", val || "")}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select method" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.paymentMethod && (
              <p className="text-sm text-red-500">
                {form.formState.errors.paymentMethod.message}
              </p>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              {...form.register("notes")}
              rows={3}
              placeholder="Payment notes..."
            />
          </div>

          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Recording..." : "Record Payment"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
