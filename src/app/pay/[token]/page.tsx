"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { format } from "date-fns";
import { api } from "@/lib/trpc";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { INVOICE_STATUS_LABELS } from "@/lib/constants";

export default function PaymentPage() {
  const params = useParams();
  const token = params.token as string;

  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const {
    data: invoice,
    isLoading,
    error,
  } = api.invoice.getByToken.useQuery({ token });

  const processPaymentMutation = api.invoice.processPaymentByToken.useMutation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="min-h-screen bg-gray-50 p-4 md:p-8 flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Invoice Not Found</CardTitle>
            <CardDescription>
              The invoice you&apos;re looking for doesn&apos;t exist or the link is invalid.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  // Show success state if already paid
  if (invoice.status === "PAID") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 p-4 md:p-8">
        <div className="max-w-2xl mx-auto">
          <Card className="border-green-200 bg-white">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl text-green-600">
                    Payment Received
                  </CardTitle>
                  <CardDescription className="mt-2">
                    Thank you! Your payment has been processed successfully.
                  </CardDescription>
                </div>
                <Badge className="bg-green-100 text-green-800 border-green-300">
                  {INVOICE_STATUS_LABELS.PAID}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <p className="text-sm text-gray-600">
                  Your payment is complete. A confirmation email has been sent to your address.
                </p>
              </div>
              {invoice.paidAt && (
                <p className="text-xs text-gray-500">
                  Paid on {format(new Date(invoice.paidAt), "MMMM d, yyyy 'at' h:mm a")}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const handlePayment = async () => {
    setIsProcessing(true);
    try {
      await processPaymentMutation.mutateAsync({
        token,
        amount: invoice.amountDue,
      });
      toast.success("Payment processed successfully!");
      // Reload to show success state
      setTimeout(() => window.location.reload(), 1500);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Payment processing failed"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const amountDueFormatted = invoice.amountDue.toFixed(2);

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Tenant Branding Header */}
        <Card className="bg-white">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                {invoice.tenant.logo && (
                  <img
                    src={invoice.tenant.logo}
                    alt={invoice.tenant.name}
                    className="h-12 w-12 object-contain"
                  />
                )}
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    {invoice.tenant.name}
                  </h1>
                  <p className="text-sm text-gray-600">
                    {invoice.tenant.address && `${invoice.tenant.address} • `}
                    {invoice.tenant.phone && (
                      <a
                        href={`tel:${invoice.tenant.phone}`}
                        className="hover:underline"
                      >
                        {invoice.tenant.phone}
                      </a>
                    )}
                  </p>
                  {invoice.tenant.email && (
                    <p className="text-sm text-gray-600">
                      <a
                        href={`mailto:${invoice.tenant.email}`}
                        className="hover:underline"
                      >
                        {invoice.tenant.email}
                      </a>
                    </p>
                  )}
                </div>
              </div>
              <Badge variant="outline">
                {INVOICE_STATUS_LABELS[invoice.status as keyof typeof INVOICE_STATUS_LABELS]}
              </Badge>
            </div>
          </CardHeader>
        </Card>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Invoice Summary */}
          <div className="lg:col-span-2 space-y-6">
            {/* Invoice Details */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Invoice Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs font-medium text-gray-500 uppercase">
                      Invoice #
                    </p>
                    <p className="text-sm font-semibold text-gray-900">
                      INV-{String(invoice.invoiceNumber).padStart(6, "0")}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500 uppercase">
                      Customer
                    </p>
                    <p className="text-sm font-semibold text-gray-900">
                      {invoice.customer.firstName} {invoice.customer.lastName}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500 uppercase">
                      Due Date
                    </p>
                    <p className="text-sm font-semibold text-gray-900">
                      {invoice.dueDate && format(new Date(invoice.dueDate), "MMM d, yyyy")}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Line Items */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Line Items</CardTitle>
              </CardHeader>
              <CardContent>
                {invoice.lineItems.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table className="text-sm">
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-left">Description</TableHead>
                          <TableHead className="text-right">Qty</TableHead>
                          <TableHead className="text-right">Unit Price</TableHead>
                          <TableHead className="text-right">Tax</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {invoice.lineItems.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium text-gray-900">
                              {item.description}
                            </TableCell>
                            <TableCell className="text-right text-gray-600">
                              {item.quantity}
                            </TableCell>
                            <TableCell className="text-right text-gray-600">
                              ${item.unitPrice.toFixed(2)}
                            </TableCell>
                            <TableCell className="text-right text-gray-600">
                              {item.taxRate}%
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              $
                              {(
                                item.quantity *
                                item.unitPrice *
                                (1 + item.taxRate / 100)
                              ).toFixed(2)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No line items</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Payment Summary & Form */}
          <div className="space-y-6">
            {/* Summary Card */}
            <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
              <CardHeader>
                <CardTitle className="text-base">Amount Due</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="font-medium">
                      ${invoice.subtotal.toFixed(2)}
                    </span>
                  </div>
                  {invoice.tax > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Tax</span>
                      <span className="font-medium">${invoice.tax.toFixed(2)}</span>
                    </div>
                  )}
                  {invoice.amountPaid > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Paid</span>
                      <span className="font-medium text-green-600">
                        -${invoice.amountPaid.toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
                <div className="border-t border-blue-200 pt-3 flex justify-between">
                  <span className="font-bold text-gray-900">Total Due</span>
                  <span className="text-2xl font-bold text-blue-600">
                    ${amountDueFormatted}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Payment Form */}
            {invoice.status === "VOID" ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Invoice Voided</CardTitle>
                  <CardDescription className="text-xs">
                    This invoice has been voided. No payment is due.
                  </CardDescription>
                </CardHeader>
              </Card>
            ) : !invoice.onlinePaymentsAvailable ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Online Payment</CardTitle>
                  <CardDescription className="text-xs">
                    Online payment is not available yet. Please contact {invoice.tenant.name} to pay this invoice.
                  </CardDescription>
                </CardHeader>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Payment Method</CardTitle>
                  <CardDescription className="text-xs">
                    Mock credit card (for demo)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label htmlFor="card" className="block text-sm font-medium text-gray-700 mb-1">
                      Card Number
                    </label>
                    <Input
                      id="card"
                      type="text"
                      placeholder="4242 4242 4242 4242"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      disabled
                      className="bg-gray-100"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="expiry" className="block text-sm font-medium text-gray-700 mb-1">
                        Expiry
                      </label>
                      <Input
                        id="expiry"
                        type="text"
                        placeholder="MM/YY"
                        value={expiry}
                        onChange={(e) => setExpiry(e.target.value)}
                        disabled
                        className="bg-gray-100"
                      />
                    </div>
                    <div>
                      <label htmlFor="cvc" className="block text-sm font-medium text-gray-700 mb-1">
                        CVC
                      </label>
                      <Input
                        id="cvc"
                        type="text"
                        placeholder="123"
                        value={cvc}
                        onChange={(e) => setCvc(e.target.value)}
                        disabled
                        className="bg-gray-100"
                      />
                    </div>
                  </div>

                  <Button
                    onClick={handlePayment}
                    disabled={isProcessing}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2"
                    size="lg"
                  >
                    {isProcessing
                      ? "Processing..."
                      : `Pay $${amountDueFormatted}`}
                  </Button>

                  <p className="text-xs text-gray-500 text-center">
                    This is a mock payment. No actual charges will be made.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
