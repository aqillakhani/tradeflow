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
import { CUSTOMER_SOURCE_LABELS } from "@/lib/constants";
import { ChevronLeft, ChevronRight, Eye } from "lucide-react";

interface CustomerListProps {
  search: string;
  source?: string;
  page: number;
  onPageChange: (page: number) => void;
}

export function CustomerList({
  search,
  source,
  page,
  onPageChange,
}: CustomerListProps) {
  const { data, isLoading } = api.customer.list.useQuery({
    page,
    limit: 25,
    search: search || undefined,
    source: source as "GOOGLE" | "YELP" | "ANGI" | "REFERRAL" | "WEBSITE" | "PHONE" | "WALK_IN" | "REPEAT" | "OTHER" | undefined,
  });

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!data || data.items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border bg-white py-12">
        <p className="text-gray-500">
          {search || source
            ? "No customers match your filters."
            : "No customers yet. Add your first customer to get started."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="hidden sm:table-cell">Email</TableHead>
              <TableHead className="hidden sm:table-cell">Phone</TableHead>
              <TableHead className="hidden md:table-cell">Source</TableHead>
              <TableHead className="hidden md:table-cell">Tags</TableHead>
              <TableHead className="w-16">View</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((customer) => (
              <TableRow key={customer.id}>
                <TableCell className="font-medium">
                  {customer.firstName} {customer.lastName}
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  {customer.email ?? "–"}
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  {customer.phone ?? "–"}
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <Badge variant="outline">
                    {CUSTOMER_SOURCE_LABELS[customer.source] ?? customer.source}
                  </Badge>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <div className="flex gap-1 flex-wrap">
                    {customer.tags.slice(0, 2).map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                    {customer.tags.length > 2 && (
                      <Badge variant="secondary" className="text-xs">
                        +{customer.tags.length - 2}
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Link href={`/customers/${customer.id}`}>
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
