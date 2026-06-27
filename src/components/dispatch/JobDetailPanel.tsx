"use client";

import Link from "next/link";
import { format } from "date-fns";
import { api } from "@/lib/trpc";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  JOB_STATUS_LABELS,
  JOB_STATUS_COLORS,
  JOB_STATUS_TRANSITIONS,
  JOB_TYPE_LABELS,
  JOB_PRIORITY_LABELS,
  JOB_PRIORITY_COLORS,
} from "@/lib/constants";
import { ExternalLink, Phone, MapPin } from "lucide-react";

interface JobDetailPanelProps {
  jobId: string | null;
  open: boolean;
  onClose: () => void;
}

export function JobDetailPanel({ jobId, open, onClose }: JobDetailPanelProps) {
  const utils = api.useUtils();
  const { data: job, isLoading } = api.job.getById.useQuery(
    { id: jobId! },
    { enabled: open && !!jobId }
  );

  const statusMutation = api.job.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Status updated");
      utils.job.getById.invalidate();
      utils.dispatch.getBoardData.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const nextStatuses = job ? (JOB_STATUS_TRANSITIONS[job.status] ?? []) : [];

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-96 sm:w-[420px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {isLoading ? (
              <Skeleton className="h-6 w-32" />
            ) : job ? (
              `Job #${String(job.jobNumber).padStart(3, "0")}`
            ) : (
              "Job Details"
            )}
          </SheetTitle>
        </SheetHeader>

        {isLoading ? (
          <div className="space-y-4 mt-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : job ? (
          <div className="space-y-4 mt-4">
            {/* Status + Priority */}
            <div className="flex items-center gap-2">
              <Badge className={JOB_STATUS_COLORS[job.status]}>
                {JOB_STATUS_LABELS[job.status]}
              </Badge>
              <Badge className={JOB_PRIORITY_COLORS[job.priority]}>
                {JOB_PRIORITY_LABELS[job.priority]}
              </Badge>
            </div>

            {/* Customer */}
            <div>
              <p className="text-sm font-medium text-gray-900">
                {job.customer.firstName} {job.customer.lastName}
              </p>
              {job.customer.phone && (
                <a
                  href={`tel:${job.customer.phone}`}
                  className="flex items-center gap-1 text-sm text-blue-600 hover:underline"
                >
                  <Phone className="h-3 w-3" />
                  {job.customer.phone}
                </a>
              )}
              {(job.address || job.customer.street) && (
                <p className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                  <MapPin className="h-3 w-3" />
                  {job.address ?? job.customer.street},{" "}
                  {job.addressCity ?? job.customer.city}
                </p>
              )}
            </div>

            <Separator />

            {/* Details */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Type</span>
                <span>{JOB_TYPE_LABELS[job.jobType]}</span>
              </div>
              {job.scheduledStartTime && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Scheduled</span>
                  <span>
                    {format(new Date(job.scheduledStartTime), "h:mm a")}
                    {job.scheduledEndTime &&
                      ` – ${format(new Date(job.scheduledEndTime), "h:mm a")}`}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">Duration</span>
                <span>{job.estimatedDurationMin} min</span>
              </div>
            </div>

            {job.description && (
              <>
                <Separator />
                <p className="text-sm text-gray-600">{job.description}</p>
              </>
            )}

            <Separator />

            {/* Quick Status Actions */}
            {nextStatuses.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-gray-500">Change Status</p>
                <div className="flex flex-wrap gap-2">
                  {nextStatuses.map((status) => (
                    <Button
                      key={status}
                      size="sm"
                      variant="outline"
                      className={JOB_STATUS_COLORS[status]}
                      disabled={statusMutation.isPending}
                      onClick={() =>
                        statusMutation.mutate({
                          id: job.id,
                          status: status as Parameters<typeof statusMutation.mutate>[0]["status"],
                        })
                      }
                    >
                      {JOB_STATUS_LABELS[status]}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* View Full Details Link */}
            <Link href={`/jobs/${job.id}`}>
              <Button variant="outline" className="w-full">
                <ExternalLink className="mr-2 h-4 w-4" />
                View Full Details
              </Button>
            </Link>
          </div>
        ) : (
          <p className="text-gray-500 mt-4">Job not found.</p>
        )}
      </SheetContent>
    </Sheet>
  );
}
