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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  JOB_STATUS_LABELS,
  JOB_STATUS_COLORS,
  JOB_STATUS_TRANSITIONS,
  JOB_TYPE_LABELS,
  JOB_PRIORITY_LABELS,
  JOB_PRIORITY_COLORS,
  EQUIPMENT_TYPE_LABELS,
} from "@/lib/constants";
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Clock,
  Pencil,
  Trash2,
  User,
} from "lucide-react";
import { format } from "date-fns";
import { JobLineItems } from "@/components/jobs/JobLineItems";
import { JobNotes } from "@/components/jobs/JobNotes";
import { JobTimeEntries } from "@/components/jobs/JobTimeEntries";

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const jobId = params.id as string;

  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: currentUser } = api.user.getCurrent.useQuery();
  const { data: job, isLoading, refetch } = api.job.getById.useQuery({
    id: jobId,
  });

  const statusMutation = api.job.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Job status updated");
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = api.job.delete.useMutation({
    onSuccess: () => {
      toast.success("Job deleted");
      router.push("/jobs");
    },
    onError: (err) => toast.error(err.message),
  });

  const canEdit =
    currentUser?.role === "OWNER" || currentUser?.role === "OFFICE_MANAGER";
  const canDelete = currentUser?.role === "OWNER";

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <p className="text-gray-500">Job not found.</p>
        <Button variant="link" onClick={() => router.push("/jobs")}>
          Back to Jobs
        </Button>
      </div>
    );
  }

  const validNextStatuses =
    JOB_STATUS_TRANSITIONS[job.status as keyof typeof JOB_STATUS_TRANSITIONS] ||
    [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/jobs")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Job #{job.jobNumber.toString().padStart(3, "0")}
            </h1>
            <p className="text-sm text-gray-500">
              {job.customer.firstName} {job.customer.lastName}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Badge className={JOB_STATUS_COLORS[job.status] ?? ""}>
            {JOB_STATUS_LABELS[job.status] ?? job.status}
          </Badge>
          <Badge className={JOB_PRIORITY_COLORS[job.priority] ?? ""}>
            {JOB_PRIORITY_LABELS[job.priority] ?? job.priority}
          </Badge>
          {canEdit && (
            <Button variant="outline" size="sm" disabled>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Button>
          )}
          {canDelete && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          )}
        </div>
      </div>

      {/* Status Transition Bar */}
      {validNextStatuses.length > 0 && (
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-4">
            <div className="flex flex-wrap gap-2">
              {validNextStatuses.map((nextStatus) => (
                <Button
                  key={nextStatus}
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    statusMutation.mutate({
                      id: jobId,
                      status: nextStatus as any,
                    })
                  }
                  disabled={statusMutation.isPending}
                  className={JOB_STATUS_COLORS[nextStatus] ?? ""}
                >
                  {statusMutation.isPending
                    ? "Updating..."
                    : JOB_STATUS_LABELS[nextStatus] ?? nextStatus}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          <JobLineItems
            jobId={jobId}
            lineItems={job.lineItems}
            canEdit={canEdit}
          />

          <JobNotes jobId={jobId} notes={job.notes} />

          <JobTimeEntries
            jobId={jobId}
            timeEntries={job.timeEntries}
            currentUserId={currentUser?.id ?? ""}
          />
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Job Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-gray-500 mb-1">Type</p>
                <Badge variant="outline">
                  {JOB_TYPE_LABELS[job.jobType] ?? job.jobType}
                </Badge>
              </div>

              {job.address && (
                <div className="flex gap-2">
                  <MapPin className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Address</p>
                    <p className="text-sm font-medium">
                      {[
                        job.address,
                        job.addressCity,
                        job.addressState,
                        job.addressZip,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>
                </div>
              )}

              {job.scheduledDate && (
                <div className="flex gap-2">
                  <Calendar className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Scheduled</p>
                    <p className="text-sm font-medium">
                      {format(new Date(job.scheduledDate), "MMM dd, yyyy")}
                      {job.scheduledStartTime && (
                        <span className="ml-1">
                          at {format(new Date(job.scheduledStartTime), "h:mm a")}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              )}

              {job.estimatedDurationMin && (
                <div className="flex gap-2">
                  <Clock className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Duration</p>
                    <p className="text-sm font-medium">
                      {job.estimatedDurationMin} minutes
                    </p>
                  </div>
                </div>
              )}

              {job.equipment && (
                <>
                  <Separator />
                  <div>
                    <p className="text-sm text-gray-500 mb-2">Equipment</p>
                    <div className="space-y-2">
                      <div className="flex items-start gap-2">
                        <p className="text-sm font-medium">
                          {EQUIPMENT_TYPE_LABELS[job.equipment.equipmentType] ??
                            job.equipment.equipmentType}
                        </p>
                      </div>
                      {job.equipment.brand && (
                        <p className="text-xs text-gray-600">
                          {job.equipment.brand}
                          {job.equipment.model && ` - ${job.equipment.model}`}
                        </p>
                      )}
                    </div>
                  </div>
                </>
              )}

              {job.assignedTechIds.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="text-sm text-gray-500 mb-2">Assigned Techs</p>
                    <div className="space-y-1">
                      {job.assignedTechIds.map((techId) => (
                        <div key={techId} className="flex items-center gap-2">
                          <User className="h-4 w-4 text-gray-400" />
                          <span className="text-sm font-medium text-gray-700">
                            Tech ID: {techId}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <Separator />
              <div>
                <p className="text-sm text-gray-500 mb-1">Created By</p>
                <p className="text-sm font-medium">{job.createdBy.name}</p>
                <p className="text-xs text-gray-500">
                  {format(new Date(job.createdAt), "MMM dd, yyyy h:mm a")}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Delete Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Job</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete Job #
              {job.jobNumber.toString().padStart(3, "0")}? This action cannot
              be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate({ id: jobId })}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete Job"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
