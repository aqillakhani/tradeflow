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
  AGREEMENT_STATUS_LABELS,
  AGREEMENT_STATUS_COLORS,
  BILLING_FREQUENCY_LABELS,
} from "@/lib/constants";
import { ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { format } from "date-fns";

interface AgreementListProps {
  status?: string;
  page: number;
  onPageChange: (page: number) => void;
}

export function AgreementList({
  status,
  page,
  onPageChange,
}: AgreementListProps) {
  const { data, isLoading } = api.agreement.list.useQuery({
    status: status as any || undefined,
  });

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border bg-white py-12">
        <p className="text-gray-500">
          {status
            ? "No agreements match your filter."
            : "No agreements yet. Create your first agreement to get started."}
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
              <TableHead>Name</TableHead>
              <TableHead className="hidden sm:table-cell">Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden md:table-cell">Price</TableHead>
              <TableHead className="hidden lg:table-cell">Billing</TableHead>
              <TableHead className="hidden lg:table-cell">Visits</TableHead>
              <TableHead className="hidden md:table-cell">End Date</TableHead>
              <TableHead className="w-16">View</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((agreement) => {
              const statusKey = agreement.status as keyof typeof AGREEMENT_STATUS_LABELS;
              const statusColor =
                AGREEMENT_STATUS_COLORS[statusKey] ||
                "bg-gray-100 text-gray-700";

              return (
                <TableRow key={agreement.id}>
                  <TableCell className="font-medium">
                    {agreement.name}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-sm text-gray-600">
                    {agreement.customer.firstName} {agreement.customer.lastName}
                  </TableCell>
                  <TableCell>
                    <Badge className={statusColor}>
                      {AGREEMENT_STATUS_LABELS[statusKey]}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    ${agreement.price.toFixed(2)}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-sm">
                    {BILLING_FREQUENCY_LABELS[agreement.billingFrequency]}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-sm">
                    {agreement._count.visits}/{agreement.visitsIncluded}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm">
                    {format(new Date(agreement.endDate), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/agreements/${agreement.id}`}>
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
    </div>
  );
}
