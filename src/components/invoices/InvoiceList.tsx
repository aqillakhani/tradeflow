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
import { INVOICE_STATUS_LABELS, INVOICE_STATUS_COLORS } from "@/lib/constants";
import { ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { format, isPast } from "date-fns";

interface InvoiceListProps {
  search: string;
  status?: string;
  page: number;
  onPageChange: (page: number) => void;
}

export function InvoiceList({
  search,
  status,
  page,
  onPageChange,
}: InvoiceListProps) {
  const { data, isLoading } = api.invoice.list.useQuery({
    page,
    limit: 25,
    search: search || undefined,
    status: status as any || undefined,
  });

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!data || data.items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border bg-white py-12">
        <p className="text-gray-500">
          {search || status
            ? "No invoices match your filters."
            : "No invoices yet. Create your first invoice to get started."}
        </p>
      </div>
    );
  }

  const isOverdue = (dueDate: string | Date | null, status: string): boolean => {
    if (!dueDate) return false;
    return (
      isPast(new Date(dueDate)) &&
      status !== "PAID" &&
      status !== "VOID"
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-md border bg-white overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice #</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Paid</TableHead>
              <TableHead className="text-right">Due</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead className="w-16">View</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((invoice) => {
              const overdue = isOverdue(invoice.dueDate, invoice.status);
              return (
                <TableRow key={invoice.id}>
                  <TableCell className="font-medium">
                    INV-{invoice.invoiceNumber.toString().padStart(3, "0")}
                  </TableCell>
                  <TableCell>
                    {invoice.customer.firstName} {invoice.customer.lastName}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={INVOICE_STATUS_COLORS[invoice.status] ?? ""}
                    >
                      {INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    ${invoice.total.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right text-green-600 font-medium">
                    ${invoice.amountPaid.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right text-red-600 font-medium">
                    ${invoice.amountDue.toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <div
                      className={
                        overdue ? "text-red-600 font-medium" : ""
                      }
                    >
                      {invoice.dueDate && format(new Date(invoice.dueDate), "MMM d, yyyy")}
                      {overdue && (
                        <div className="text-xs text-red-600">
                          <Badge variant="destructive" className="mt-1">
                            Overdue
                          </Badge>
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Link href={`/invoices/${invoice.id}`}>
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
