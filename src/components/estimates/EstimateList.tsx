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
  ESTIMATE_STATUS_LABELS,
  ESTIMATE_STATUS_COLORS,
} from "@/lib/constants";
import { ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { format, isPast } from "date-fns";

interface EstimateListProps {
  search: string;
  status?: string;
  page: number;
  onPageChange: (page: number) => void;
}

export function EstimateList({
  search,
  status,
  page,
  onPageChange,
}: EstimateListProps) {
  const { data, isLoading } = api.estimate.list.useQuery({
    page,
    limit: 25,
    search: search || undefined,
    status: (status as any) || undefined,
  });

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!data || data.items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border bg-white py-12">
        <p className="text-gray-500">
          {search || status
            ? "No estimates match your filters."
            : "No estimates yet. Create your first estimate to get started."}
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
              <TableHead>EST #</TableHead>
              <TableHead className="hidden sm:table-cell">Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden md:table-cell">Total</TableHead>
              <TableHead className="hidden lg:table-cell">Valid Until</TableHead>
              <TableHead className="hidden sm:table-cell">Created</TableHead>
              <TableHead className="w-16">View</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((estimate) => {
              const isExpired =
                estimate.validUntil && isPast(new Date(estimate.validUntil));

              return (
                <TableRow key={estimate.id}>
                  <TableCell className="font-medium">
                    EST-{estimate.estimateNumber.toString().padStart(3, "0")}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {estimate.customer.firstName} {estimate.customer.lastName}
                  </TableCell>
                  <TableCell>
                    {isExpired && estimate.status !== "EXPIRED" ? (
                      <span className="text-sm font-medium text-orange-600">
                        Expired
                      </span>
                    ) : (
                      <Badge className={ESTIMATE_STATUS_COLORS[estimate.status] ?? ""}>
                        {ESTIMATE_STATUS_LABELS[estimate.status] ?? estimate.status}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    ${estimate.total.toFixed(2)}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {estimate.validUntil
                      ? format(new Date(estimate.validUntil), "MMM dd, yyyy")
                      : "—"}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {format(new Date(estimate.createdAt), "MMM dd, yyyy")}
                  </TableCell>
                  <TableCell>
                    <Link href={`/estimates/${estimate.id}`}>
                      <Button variant="ghost" size="icon">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              );
            })}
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
