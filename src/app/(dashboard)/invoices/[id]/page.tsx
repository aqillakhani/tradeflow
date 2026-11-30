"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_COLORS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/constants";
import {
  ArrowLeft,
  Download,
  Send,
  Plus,
  Copy,
  Check,
} from "lucide-react";
import { format } from "date-fns";
import { RecordPaymentModal } from "@/components/invoices/RecordPaymentModal";

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params.id as string;

  const [recordPaymentOpen, setRecordPaymentOpen] = useState(false);
  const [voidOpen, setVoidOpen] = useState(false);
  const [copiedPaymentLink, setCopiedPaymentLink] = useState(false);

  const { data: currentUser } = api.user.getCurrent.useQuery();
  const { data: invoice, isLoading, refetch } = api.invoice.getById.useQuery({
    id: invoiceId,
  });

  const sendMutation = api.invoice.send.useMutation({
    onSuccess: () => {
      toast.success("Invoice sent to customer");
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const voidMutation = api.invoice.void.useMutation({
    onSuccess: () => {
      toast.success("Invoice voided");
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const canVoid = currentUser?.role === "OWNER";

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <p className="text-gray-500">Invoice not found.</p>
        <Button variant="link" onClick={() => router.push("/invoices")}>
          Back to Invoices
        </Button>
      </div>
    );
  }

  const handleCopyPaymentLink = () => {
    const paymentLink = `${window.location.origin}/pay/${invoice.token}`;
    navigator.clipboard.writeText(paymentLink);
    setCopiedPaymentLink(true);
    setTimeout(() => setCopiedPaymentLink(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/invoices")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              INV-{invoice.invoiceNumber.toString().padStart(3, "0")}
            </h1>
            <p className="text-sm text-gray-500">
              {invoice.customer.firstName} {invoice.customer.lastName}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Badge className={INVOICE_STATUS_COLORS[invoice.status] ?? ""}>
            {INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status}
          </Badge>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        {invoice.status === "DRAFT" && (
          <Button
            onClick={() => sendMutation.mutate({ id: invoiceId })}
            disabled={sendMutation.isPending}
          >
            <Send className="mr-2 h-4 w-4" />
            Send Invoice
          </Button>
        )}
        <Button variant="outline">
          <Download className="mr-2 h-4 w-4" />
          Download PDF
        </Button>
        {invoice.status !== "VOID" && invoice.status !== "PAID" && (
          <Button
            variant="outline"
            onClick={() => setRecordPaymentOpen(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            Record Payment
          </Button>
        )}
        {canVoid && invoice.status !== "VOID" && (
          <Button
            variant="destructive"
            onClick={() => setVoidOpen(true)}
          >
            Void Invoice
          </Button>
        )}
      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Line Items */}
        <div className="lg:col-span-2 space-y-6">
          {/* Line Items Table */}
          <Card>
            <CardHeader>
              <CardTitle>Line Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Unit Price</TableHead>
                      <TableHead className="text-right">Tax Rate</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoice.lineItems && invoice.lineItems.length > 0 ? (
                      invoice.lineItems.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">
                            {item.description}
                          </TableCell>
                          <TableCell className="text-right">
                            {item.quantity}
                          </TableCell>
                          <TableCell className="text-right">
                            ${item.unitPrice.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right">
                            {(item.taxRate * 100).toFixed(1)}%
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            ${(
                              item.quantity *
                              item.unitPrice *
                              (1 + item.taxRate)
                            ).toFixed(2)}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-gray-500 py-8">
                          No line items
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Totals */}
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-3">
                <div className="flex justify-end gap-8">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-medium w-32 text-right">
                    ${(
                      invoice.total -
                      invoice.lineItems.reduce(
                        (sum, item) =>
                          sum + item.quantity * item.unitPrice * item.taxRate,
                        0
                      )
                    ).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-end gap-8">
                  <span className="text-gray-600">Tax:</span>
                  <span className="font-medium w-32 text-right">
                    ${invoice.lineItems.reduce(
                      (sum, item) =>
                        sum + item.quantity * item.unitPrice * item.taxRate,
                      0
                    ).toFixed(2)}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-end gap-8">
                  <span className="text-lg font-semibold">Total:</span>
                  <span className="font-bold w-32 text-right text-lg">
                    ${invoice.total.toFixed(2)}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-end gap-8">
                  <span className="text-gray-600">Amount Paid:</span>
                  <span className="font-medium w-32 text-right text-green-600">
                    ${invoice.amountPaid.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-end gap-8">
                  <span className="text-gray-600">Amount Due:</span>
                  <span className="font-medium w-32 text-right text-red-600">
                    ${invoice.amountDue.toFixed(2)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment History */}
          {invoice.payments && invoice.payments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Payment History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Notes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {invoice.payments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell>
                            {format(
                              new Date(payment.processedAt),
                              "MMM d, yyyy"
                            )}
                          </TableCell>
                          <TableCell className="font-medium">
                            ${payment.amount.toFixed(2)}
                          </TableCell>
                          <TableCell>
                            {PAYMENT_METHOD_LABELS[payment.paymentMethod] ??
                              payment.paymentMethod}
                          </TableCell>
                          <TableCell className="text-gray-600">
                            {payment.notes || "–"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - Info */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Invoice Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">
                  Customer
                </p>
                <p className="font-medium">
                  {invoice.customer.firstName} {invoice.customer.lastName}
                </p>
              </div>

              {invoice.job && (
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold mb-1">
                    Job
                  </p>
                  <Button
                    variant="link"
                    className="p-0 h-auto text-blue-600"
                    onClick={() =>
                      router.push(`/jobs/${invoice.job!.id}`)
                    }
                  >
                    Job #{invoice.job!.jobNumber
                      .toString()
                      .padStart(3, "0")}
                  </Button>
                </div>
              )}

              {invoice.estimate && (
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold mb-1">
                    Estimate
                  </p>
                  <Button
                    variant="link"
                    className="p-0 h-auto text-blue-600"
                    onClick={() =>
                      router.push(`/estimates/${invoice.estimate!.id}`)
                    }
                  >
                    EST-{invoice.estimate!.estimateNumber
                      .toString()
                      .padStart(3, "0")}
                  </Button>
                </div>
              )}

              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">
                  Due Date
                </p>
                <p className="font-medium">
                  {invoice.dueDate && format(new Date(invoice.dueDate), "MMM d, yyyy")}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">
                  Created By
                </p>
                <p className="font-medium">{invoice.createdBy.name}</p>
              </div>

              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">
                  Created
                </p>
                <p className="font-medium">
                  {format(new Date(invoice.createdAt), "MMM d, yyyy")}
                </p>
              </div>
            </CardContent>
          </Card>

          {invoice.status !== "VOID" && invoice.status !== "DRAFT" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Payment Link</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-gray-600">
                  Share this link so your customer can view this invoice.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`${window.location.origin}/pay/${invoice.token}`}
                    className="flex-1 px-2 py-1 text-xs border rounded bg-gray-50 font-mono"
                  />
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={handleCopyPaymentLink}
                  >
                    {copiedPaymentLink ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Record Payment Modal */}
      <RecordPaymentModal
        invoiceId={invoiceId}
        amountDue={invoice.amountDue}
        open={recordPaymentOpen}
        onClose={() => setRecordPaymentOpen(false)}
        onSuccess={() => {
          setRecordPaymentOpen(false);
          refetch();
        }}
      />

      {/* Void Confirmation Dialog */}
      <Dialog open={voidOpen} onOpenChange={setVoidOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Void Invoice</DialogTitle>
            <DialogDescription>
              Are you sure you want to void this invoice? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVoidOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                voidMutation.mutate({ id: invoiceId });
                setVoidOpen(false);
              }}
              disabled={voidMutation.isPending}
            >
              {voidMutation.isPending ? "Voiding..." : "Void Invoice"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
