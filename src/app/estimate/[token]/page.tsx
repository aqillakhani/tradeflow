"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { format } from "date-fns";
import { api } from "@/lib/trpc";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { SignatureCanvas } from "@/components/estimates/SignatureCanvas";
import { ESTIMATE_STATUS_LABELS, ESTIMATE_TIER_LABELS } from "@/lib/constants";

export default function EstimatePage() {
  const params = useParams();
  const token = params.token as string;

  const [selectedOptionId, setSelectedOptionId] = useState<string | undefined>();
  const [signatureUrl, setSignatureUrl] = useState<string>("");
  const [isAccepting, setIsAccepting] = useState(false);
  const [isDeclining, setIsDeclining] = useState(false);

  const {
    data: estimate,
    isLoading,
    error,
  } = api.estimate.getByToken.useQuery({ token });

  const acceptMutation = api.estimate.acceptByToken.useMutation();
  const declineMutation = api.estimate.declineByToken.useMutation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  if (error || !estimate) {
    return (
      <div className="min-h-screen bg-gray-50 p-4 md:p-8 flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Estimate Not Found</CardTitle>
            <CardDescription>
              The estimate you&apos;re looking for doesn&apos;t exist or the link is invalid.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  // Show status card if already accepted
  if (estimate.status === "ACCEPTED") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 p-4 md:p-8">
        <div className="max-w-2xl mx-auto">
          <Card className="border-green-200 bg-white">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl text-green-600">
                    Estimate Accepted
                  </CardTitle>
                  <CardDescription className="mt-2">
                    Thank you! Your estimate has been accepted.
                  </CardDescription>
                </div>
                <Badge className="bg-green-100 text-green-800 border-green-300">
                  {ESTIMATE_STATUS_LABELS.ACCEPTED}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <p className="text-sm text-gray-600">
                  We&apos;ve received your acceptance and will be in touch shortly to schedule the work.
                </p>
              </div>
              {estimate.signedAt && (
                <p className="text-xs text-gray-500">
                  Signed on {format(new Date(estimate.signedAt), "MMMM d, yyyy 'at' h:mm a")}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Show status card if declined
  if (estimate.status === "DECLINED") {
    return (
      <div className="min-h-screen bg-gray-50 p-4 md:p-8">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl">Estimate Declined</CardTitle>
                  <CardDescription className="mt-2">
                    You&apos;ve declined this estimate.
                  </CardDescription>
                </div>
                <Badge variant="secondary">
                  {ESTIMATE_STATUS_LABELS.DECLINED}
                </Badge>
              </div>
            </CardHeader>
          </Card>
        </div>
      </div>
    );
  }

  // Show status card if the estimate can no longer be answered
  if (estimate.isExpired) {
    return (
      <div className="min-h-screen bg-gray-50 p-4 md:p-8">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl">Estimate Expired</CardTitle>
                  <CardDescription className="mt-2">
                    This estimate is no longer valid. Please ask {estimate.tenant.name} for an updated estimate.
                  </CardDescription>
                </div>
                <Badge variant="secondary">
                  {ESTIMATE_STATUS_LABELS.EXPIRED}
                </Badge>
              </div>
            </CardHeader>
          </Card>
        </div>
      </div>
    );
  }

  const isGBB = estimate.isGoodBetterBest && estimate.options.length === 3;

  const handleAccept = async () => {
    if (isGBB && !selectedOptionId) {
      toast.error("Please select an option");
      return;
    }
    if (!signatureUrl) {
      toast.error("Please sign to accept this estimate");
      return;
    }

    setIsAccepting(true);
    try {
      await acceptMutation.mutateAsync({
        token,
        selectedOptionId,
        signatureUrl,
      });
      toast.success("Estimate accepted successfully");
      // Reload to show success state
      setTimeout(() => window.location.reload(), 1000);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to accept estimate"
      );
    } finally {
      setIsAccepting(false);
    }
  };

  const handleDecline = async () => {
    setIsDeclining(true);
    try {
      await declineMutation.mutateAsync({ token });
      toast.success("Estimate declined");
      // Reload to show success state
      setTimeout(() => window.location.reload(), 1000);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to decline estimate"
      );
    } finally {
      setIsDeclining(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Tenant Branding Header */}
        <Card className="bg-white">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                {estimate.tenant.logo && (
                  <img
                    src={estimate.tenant.logo}
                    alt={estimate.tenant.name}
                    className="h-12 w-12 object-contain"
                  />
                )}
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    {estimate.tenant.name}
                  </h1>
                  <p className="text-sm text-gray-600">
                    {estimate.tenant.address && `${estimate.tenant.address} • `}
                    {estimate.tenant.phone && <a href={`tel:${estimate.tenant.phone}`} className="hover:underline">{estimate.tenant.phone}</a>}
                  </p>
                  {estimate.tenant.email && (
                    <p className="text-sm text-gray-600">
                      <a href={`mailto:${estimate.tenant.email}`} className="hover:underline">
                        {estimate.tenant.email}
                      </a>
                    </p>
                  )}
                </div>
              </div>
              <Badge variant="outline">
                {ESTIMATE_STATUS_LABELS[estimate.status as keyof typeof ESTIMATE_STATUS_LABELS]}
              </Badge>
            </div>
          </CardHeader>
        </Card>

        {/* Customer Info & Estimate Details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Estimate Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase">
                  Estimate #
                </p>
                <p className="text-sm font-semibold text-gray-900">
                  EST-{String(estimate.estimateNumber).padStart(6, "0")}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase">
                  Customer
                </p>
                <p className="text-sm font-semibold text-gray-900">
                  {estimate.customer.firstName} {estimate.customer.lastName}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase">
                  Created
                </p>
                <p className="text-sm font-semibold text-gray-900">
                  {format(new Date(estimate.createdAt), "MMM d, yyyy")}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase">
                  Valid Until
                </p>
                <p className="text-sm font-semibold text-gray-900">
                  {estimate.validUntil && format(new Date(estimate.validUntil), "MMM d, yyyy")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Estimate Options */}
        {isGBB ? (
          <div className="grid gap-6 lg:grid-cols-3">
            {estimate.options.map((option) => (
              <Card
                key={option.id}
                className={`cursor-pointer transition-all ${
                  selectedOptionId === option.id
                    ? "border-blue-500 bg-blue-50 border-2"
                    : "hover:border-gray-400"
                }`}
                onClick={() => setSelectedOptionId(option.id)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">
                        {ESTIMATE_TIER_LABELS[option.tier as keyof typeof ESTIMATE_TIER_LABELS] || option.name}
                      </CardTitle>
                      {option.description && (
                        <CardDescription className="mt-1">
                          {option.description}
                        </CardDescription>
                      )}
                    </div>
                    {selectedOptionId === option.id && (
                      <Badge className="bg-blue-600">Selected</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Line Items Table */}
                  {option.lineItems.length > 0 ? (
                    <div className="overflow-x-auto">
                      <Table className="text-sm">
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-left">Item</TableHead>
                            <TableHead className="text-right">Qty</TableHead>
                            <TableHead className="text-right">Price</TableHead>
                            <TableHead className="text-right">Total</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {option.lineItems.map((item) => (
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
                              <TableCell className="text-right font-medium">
                                $
                                {(item.quantity * item.unitPrice).toFixed(2)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">No line items</p>
                  )}

                  {/* Totals */}
                  <div className="space-y-2 pt-4 border-t">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="font-medium">
                        ${option.subtotal.toFixed(2)}
                      </span>
                    </div>
                    {option.tax > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Tax</span>
                        <span className="font-medium">
                          ${option.tax.toFixed(2)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-lg font-bold pt-2 border-t">
                      <span>Total</span>
                      <span>${option.total.toFixed(2)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          /* Single Option Card */
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Estimate</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {estimate.options[0]?.lineItems.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Item</TableHead>
                        <TableHead className="text-right">Qty</TableHead>
                        <TableHead className="text-right">Unit Price</TableHead>
                        <TableHead className="text-right">Tax Rate</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {estimate.options[0]?.lineItems.map((item) => (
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
                            {item.taxRate}%
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            $
                            {(item.quantity * item.unitPrice * (1 + item.taxRate / 100)).toFixed(
                              2
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-sm text-gray-500">No line items</p>
              )}

              {/* Totals */}
              {estimate.options[0] && (
                <div className="space-y-2 p-4 bg-gray-50 rounded-lg">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="font-medium">
                      ${estimate.options[0].subtotal.toFixed(2)}
                    </span>
                  </div>
                  {estimate.options[0].tax > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tax</span>
                      <span className="font-medium">
                        ${estimate.options[0].tax.toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold pt-2 border-t border-gray-200">
                    <span>Total</span>
                    <span>${estimate.options[0].total.toFixed(2)}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Notes */}
        {estimate.notes && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">
                {estimate.notes}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Signature Canvas */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Customer Signature</CardTitle>
            <CardDescription>
              Please sign below to accept this estimate
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SignatureCanvas onSignature={setSignatureUrl} />
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-3 justify-center pb-8">
          <Button
            size="lg"
            onClick={handleAccept}
            disabled={isAccepting || isDeclining}
            className="bg-green-600 hover:bg-green-700"
          >
            {isAccepting ? "Accepting..." : "Accept Estimate"}
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={handleDecline}
            disabled={isAccepting || isDeclining}
          >
            {isDeclining ? "Declining..." : "Decline"}
          </Button>
        </div>
      </div>
    </div>
  );
}
