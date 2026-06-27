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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AGREEMENT_STATUS_LABELS,
  AGREEMENT_STATUS_COLORS,
  BILLING_FREQUENCY_LABELS,
  VISIT_STATUS_LABELS,
  VISIT_STATUS_COLORS,
} from "@/lib/constants";
import { ArrowLeft, Plus, CheckCircle, Calendar } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { AddVisitModal } from "@/components/agreements/AddVisitModal";

export default function AgreementDetailPage() {
  const params = useParams();
  const router = useRouter();
  const agreementId = params.id as string;

  const [addVisitOpen, setAddVisitOpen] = useState(false);

  const { data: agreement, isLoading, refetch } = api.agreement.getById.useQuery(
    { id: agreementId },
    { enabled: !!agreementId }
  );

  const completeVisitMutation = api.agreement.completeVisit.useMutation({
    onSuccess: () => {
      toast.success("Visit marked as completed");
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const createJobMutation = api.agreement.createJobFromVisit.useMutation({
    onSuccess: (data) => {
      toast.success("Job created from visit");
      router.push(`/jobs/${data.id}`);
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!agreement) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <p className="text-gray-500">Agreement not found.</p>
        <Button variant="link" onClick={() => router.push("/agreements")}>
          Back to Agreements
        </Button>
      </div>
    );
  }

  const status = agreement.status as keyof typeof AGREEMENT_STATUS_LABELS;
  const statusColor =
    AGREEMENT_STATUS_COLORS[status] || "bg-gray-100 text-gray-700";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push("/agreements")}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {agreement.name}
          </h1>
          <p className="text-sm text-gray-500">{agreement.customer.firstName} {agreement.customer.lastName}</p>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column */}
        <div className="lg:col-span-1 space-y-4">
          {/* Status Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Status</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge className={statusColor}>
                {AGREEMENT_STATUS_LABELS[status]}
              </Badge>
            </CardContent>
          </Card>

          {/* Customer Info Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Customer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Link
                href={`/customers/${agreement.customer.id}`}
                className="font-semibold text-blue-600 hover:underline block"
              >
                {agreement.customer.firstName} {agreement.customer.lastName}
              </Link>
              {agreement.customer.email && (
                <div>
                  <span className="text-gray-500">Email: </span>
                  <a
                    href={`mailto:${agreement.customer.email}`}
                    className="text-blue-600 hover:underline"
                  >
                    {agreement.customer.email}
                  </a>
                </div>
              )}
              {agreement.customer.phone && (
                <div>
                  <span className="text-gray-500">Phone: </span>
                  <a
                    href={`tel:${agreement.customer.phone}`}
                    className="text-blue-600 hover:underline"
                  >
                    {agreement.customer.phone}
                  </a>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Agreement Details Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <span className="text-gray-500">Start Date</span>
                <p className="font-semibold">
                  {format(new Date(agreement.startDate), "MMM d, yyyy")}
                </p>
              </div>
              <div>
                <span className="text-gray-500">End Date</span>
                <p className="font-semibold">
                  {format(new Date(agreement.endDate), "MMM d, yyyy")}
                </p>
              </div>
              <Separator />
              <div>
                <span className="text-gray-500">Price</span>
                <p className="font-semibold">
                  ${agreement.price.toFixed(2)}
                </p>
              </div>
              <div>
                <span className="text-gray-500">Billing Frequency</span>
                <p className="font-semibold">
                  {BILLING_FREQUENCY_LABELS[agreement.billingFrequency] ||
                    agreement.billingFrequency}
                </p>
              </div>
              <div>
                <span className="text-gray-500">Renewal Type</span>
                <p className="font-semibold capitalize">
                  {agreement.renewalType.toLowerCase()}
                </p>
              </div>
              {agreement.benefits && (
                <>
                  <Separator />
                  <div>
                    <span className="text-gray-500">Benefits</span>
                    <p className="font-semibold whitespace-pre-wrap">
                      {agreement.benefits}
                    </p>
                  </div>
                </>
              )}
              {agreement.notes && (
                <>
                  <Separator />
                  <div>
                    <span className="text-gray-500">Notes</span>
                    <p className="font-semibold whitespace-pre-wrap">
                      {agreement.notes}
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Visits */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base">
                Visits ({agreement.visits.length}/{agreement.visitsIncluded})
              </CardTitle>
              <Button
                size="sm"
                onClick={() => setAddVisitOpen(true)}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Visit
              </Button>
            </CardHeader>
            <CardContent>
              {agreement.visits.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <Calendar className="h-12 w-12 text-gray-300 mb-2" />
                  <p className="text-gray-500">No visits scheduled yet.</p>
                </div>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Scheduled Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="hidden sm:table-cell">
                          Job
                        </TableHead>
                        <TableHead className="w-32">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {agreement.visits.map((visit) => (
                        <TableRow key={visit.id}>
                          <TableCell className="font-medium">
                            {format(
                              new Date(visit.scheduledDate),
                              "MMM d, yyyy"
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge
                              className={
                                VISIT_STATUS_COLORS[
                                  visit.status as keyof typeof VISIT_STATUS_COLORS
                                ]
                              }
                            >
                              {VISIT_STATUS_LABELS[visit.status]}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            {visit.jobId ? (
                              <Link
                                href={`/jobs/${visit.jobId}`}
                                className="text-blue-600 hover:underline text-sm"
                              >
                                View Job
                              </Link>
                            ) : (
                              <span className="text-gray-400 text-sm">
                                —
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right space-x-2">
                            {visit.status === "SCHEDULED" && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    completeVisitMutation.mutate({
                                      visitId: visit.id,
                                    })
                                  }
                                  disabled={
                                    completeVisitMutation.isPending
                                  }
                                >
                                  Complete
                                </Button>
                                {!visit.jobId && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      createJobMutation.mutate({
                                        visitId: visit.id,
                                      })
                                    }
                                    disabled={
                                      createJobMutation.isPending
                                    }
                                  >
                                    Create Job
                                  </Button>
                                )}
                              </>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <AddVisitModal
        open={addVisitOpen}
        onClose={() => setAddVisitOpen(false)}
        agreementId={agreementId}
        onVisitAdded={() => {
          refetch();
          setAddVisitOpen(false);
        }}
      />
    </div>
  );
}
