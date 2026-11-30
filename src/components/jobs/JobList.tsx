"use client";

import Link from "next/link";
import { api } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  JOB_STATUS_LABELS,
  JOB_STATUS_COLORS,
  JOB_TYPE_LABELS,
  JOB_PRIORITY_COLORS,
} from "@/lib/constants";
import { ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { format } from "date-fns";

interface JobListProps {
  search: string;
  status?: string;
  jobType?: string;
  priority?: string;
  page: number;
  onPageChange: (page: number) => void;
}

export function JobList({
  search,
  status,
  jobType,
  priority,
  page,
  onPageChange,
}: JobListProps) {
  const { data, isLoading } = api.job.list.useQuery({
    page,
    limit: 25,
    search: search || undefined,
    status: status as any || undefined,
    jobType: jobType as any || undefined,
    priority: priority as any || undefined,
  });

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!data || data.items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border bg-white py-12">
        <p className="text-gray-500">
          {search || status || jobType || priority
            ? "No jobs match your filters."
            : "No jobs yet. Create your first job to get started."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-md border bg-white overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Job #</TableHead>
              <TableHead className="hidden sm:table-cell">Customer</TableHead>
              <TableHead className="hidden md:table-cell">Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden sm:table-cell">Priority</TableHead>
              <TableHead className="hidden md:table-cell">Date</TableHead>
              <TableHead className="w-16">View</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((job) => (
              <TableRow
                key={job.id}
                className={
                  job.priority === "EMERGENCY" ? "border-l-4 border-red-500" : ""
                }
              >
                <TableCell className="font-medium">
                  #{job.jobNumber.toString().padStart(3, "0")}
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  {job.customer.firstName} {job.customer.lastName}
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <Badge variant="outline">
                    {JOB_TYPE_LABELS[job.jobType] ?? job.jobType}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge className={JOB_STATUS_COLORS[job.status] ?? ""}>
                    {JOB_STATUS_LABELS[job.status] ?? job.status}
                  </Badge>
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <Badge className={JOB_PRIORITY_COLORS[job.priority] ?? ""}>
                    {job.priority}
                  </Badge>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  {job.scheduledDate
                    ? format(new Date(job.scheduledDate), "MMM dd, yyyy")
                    : "–"}
                </TableCell>
                <TableCell>
                  <Link href={`/jobs/${job.id}`}>
                    <Button variant="ghost" size="icon">
                      <Eye className="h-4 w-4" />
                    </Button>
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Showing {(page - 1) * data.limit + 1} to{" "}
            {Math.min(page * data.limit, data.total)} of {data.total}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= data.totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
