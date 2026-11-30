"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  ESTIMATE_STATUS_LABELS,
  ESTIMATE_STATUS_COLORS,
  DISCOUNT_TYPE_LABELS,
  MANAGER_ROLES,
} from "@/lib/constants";
import {
  ArrowLeft,
  Download,
  Send,
  ArrowRight,
  Copy,
  Check,
} from "lucide-react";
import { format } from "date-fns";
import { OptionEditor } from "@/components/estimates/OptionEditor";

export default function EstimateDetailPage() {
  const params = useParams();
  const router = useRouter();
  const estimateId = params.id as string;

  const [notesValue, setNotesValue] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [discountAmount, setDiscountAmount] = useState("");
  const [copiedCustomerLink, setCopiedCustomerLink] = useState(false);

  const { data: currentUser } = api.user.getCurrent.useQuery();
  const { data: estimate, isLoading, refetch } = api.estimate.getById.useQuery({
    id: estimateId,
  });

  const utils = api.useUtils();

  const sendMutation = api.estimate.send.useMutation({
    onSuccess: () => {
      toast.success("Estimate sent");
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const convertMutation = api.estimate.convertToInvoice.useMutation({
    onSuccess: (invoice) => {
      toast.success("Converted to invoice");
      router.push(`/invoices/${invoice.id}`);
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = api.estimate.update.useMutation({
    onSuccess: () => {
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const canEdit =
    !!(currentUser && MANAGER_ROLES.includes(currentUser.role as any));
  const canConvert = estimate?.status === "ACCEPTED" && canEdit;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!estimate) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <p className="text-gray-500">Estimate not found.</p>
        <Button variant="link" onClick={() => router.push("/estimates")}>
          Back to Estimates
        </Button>
      </div>
    );
  }

  const handleCopyCustomerLink = () => {
    const customerLink = `${window.location.origin}/estimate/${estimate.token}`;
    navigator.clipboard.writeText(customerLink);
    setCopiedCustomerLink(true);
    setTimeout(() => setCopiedCustomerLink(false), 2000);
  };

  function handleNotesBlur() {
    if (estimate && notesValue !== (estimate.notes || "")) {
      updateMutation.mutate({
        id: estimateId,
        notes: notesValue || undefined,
      });
    }
  }

  function handleDiscountChange() {
    const amount = discountAmount ? parseFloat(discountAmount) : 0;
    if (amount > 0) {
      updateMutation.mutate({
        id: estimateId,
        discountType,
        discountAmount: amount,
      });
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/estimates")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              EST-{estimate.estimateNumber.toString().padStart(3, "0")}
            </h1>
            <p className="text-sm text-gray-500">
              {estimate.customer.firstName} {estimate.customer.lastName}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Badge className={ESTIMATE_STATUS_COLORS[estimate.status] ?? ""}>
            {ESTIMATE_STATUS_LABELS[estimate.status] ?? estimate.status}
          </Badge>
          {estimate.status === "DRAFT" && (
            <Button
              size="sm"
              onClick={() => sendMutation.mutate({ id: estimateId })}
              disabled={sendMutation.isPending}
            >
              <Send className="mr-2 h-4 w-4" />
              Send
            </Button>
          )}
          <a href={`/api/pdf/estimate/${estimateId}`} target="_blank">
            <Button variant="outline" size="sm">
              <Download className="mr-2 h-4 w-4" />
              PDF
            </Button>
          </a>
          {canConvert && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => convertMutation.mutate({ id: estimateId })}
              disabled={convertMutation.isPending}
            >
              <ArrowRight className="mr-2 h-4 w-4" />
              Invoice
            </Button>
          )}
        </div>
      </div>

      {/* Info Section */}
      <Card>
        <CardHeader>
          <CardTitle>Estimate Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm text-gray-500 mb-1">Customer</p>
              <p className="font-medium">
                {estimate.customer.firstName} {estimate.customer.lastName}
              </p>
            </div>

            {estimate.job && (
              <div>
                <p className="text-sm text-gray-500 mb-1">Related Job</p>
                {estimate.job && (
                  <Button
                    variant="link"
                    className="p-0 h-auto"
                    onClick={() => router.push(`/jobs/${estimate.job!.id}`)}
                  >
                    Job #{estimate.job!.jobNumber.toString().padStart(3, "0")}
                  </Button>
                )}
              </div>
            )}

            {estimate.validUntil && (
              <div>
                <p className="text-sm text-gray-500 mb-1">Valid Until</p>
                <p className="font-medium">
                  {format(new Date(estimate.validUntil), "MMM dd, yyyy")}
                </p>
              </div>
            )}

            <div>
              <p className="text-sm text-gray-500 mb-1">Created By</p>
              <p className="font-medium">{estimate.createdBy.name}</p>
            </div>
          </div>

          <Separator />

          {/* Discount Section */}
          <div>
            <p className="text-sm font-medium mb-3">Discount (Optional)</p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="discountType">Type</Label>
                <Select
                  value={discountType}
                  onValueChange={(val: any) => setDiscountType(val)}
                >
                  <SelectTrigger id="discountType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENT">
                      {DISCOUNT_TYPE_LABELS.PERCENT}
                    </SelectItem>
                    <SelectItem value="FIXED">
                      {DISCOUNT_TYPE_LABELS.FIXED}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="discountAmount">
                  Amount {discountType === "PERCENT" ? "(%)" : "($)"}
                </Label>
                <Input
                  id="discountAmount"
                  type="number"
                  placeholder="0"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                  onBlur={handleDiscountChange}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Notes Section */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Add any notes about this estimate..."
              value={notesValue || estimate.notes || ""}
              onChange={(e) => setNotesValue(e.target.value)}
              onBlur={handleNotesBlur}
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      {/* Customer Link */}
      {estimate.status !== "DRAFT" && (
        <Card>
          <CardHeader>
            <CardTitle>Customer Link</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">
              Share this link so your customer can review, accept, or decline this estimate.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={`${window.location.origin}/estimate/${estimate.token}`}
                className="flex-1 px-2 py-1 text-xs border rounded bg-gray-50 font-mono"
              />
              <Button size="icon" variant="outline" onClick={handleCopyCustomerLink}>
                {copiedCustomerLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Options Section */}
      {estimate.isGoodBetterBest ? (
        <div className="grid gap-6 lg:grid-cols-3">
          {estimate.options.map((option) => (
            <OptionEditor
              key={option.id}
              option={option}
              estimateId={estimateId}
              canEdit={canEdit}
            />
          ))}
        </div>
      ) : (
        estimate.options.length > 0 && (
          <OptionEditor
            option={estimate.options[0]}
            estimateId={estimateId}
            canEdit={canEdit}
          />
        )
      )}
    </div>
  );
}
