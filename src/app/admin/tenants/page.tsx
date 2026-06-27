"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Search } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/trpc";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle } from "lucide-react";

function TenantSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 10 }).map((_, i) => (
        <Skeleton key={i} className="h-10 rounded" />
      ))}
    </div>
  );
}

const getTierColor = (tier: string) => {
  switch (tier) {
    case "FREE":
      return "secondary";
    case "PRO":
      return "default";
    case "ENTERPRISE":
      return "default";
    default:
      return "outline";
  }
};

const getStripeStatusColor = (status: string) => {
  switch (status) {
    case "CONNECTED":
      return "default";
    case "PENDING":
      return "secondary";
    case "FAILED":
      return "destructive";
    default:
      return "outline";
  }
};

export default function TenantsPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const limit = 25;

  const { data: tenants, isLoading } = api.admin.tenantList.useQuery({
    search: search || undefined,
    page,
    limit,
  });

  const totalPages = useMemo(
    () => (tenants ? Math.ceil(tenants.total / tenants.limit) : 0),
    [tenants]
  );

  if (isLoading || !tenants) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Tenants</h1>
          <p className="text-gray-600">Manage all platform tenants</p>
        </div>

        <div>
          <Input
            placeholder="Search tenants..."
            disabled
            className="w-full sm:w-64"
          />
        </div>

        <Card>
          <CardContent className="pt-6">
            <TenantSkeleton />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Tenants</h1>
        <p className="text-gray-600">
          Manage all platform tenants ({tenants.total} total)
        </p>
      </div>

      {/* Search */}
      <div className="relative w-full sm:w-64">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search tenants..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="pl-8"
        />
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-b">
                <TableHead>Name</TableHead>
                <TableHead>Trade Type</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead>Customers</TableHead>
                <TableHead>Users</TableHead>
                <TableHead>Jobs</TableHead>
                <TableHead>Invoices</TableHead>
                <TableHead>Stripe Status</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tenants.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">
                    <div className="flex flex-col items-center gap-2 text-gray-500">
                      <AlertCircle className="w-5 h-5" />
                      <p>No tenants found</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                tenants.items.map((tenant) => (
                  <TableRow key={tenant.id} className="border-b">
                    <TableCell>
                      <Link
                        href={`/admin/tenants/${tenant.id}`}
                        className="text-blue-600 hover:text-blue-700 font-medium"
                      >
                        {tenant.name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {tenant.tradeType}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getTierColor(tenant.subscriptionTier)}>
                        {tenant.subscriptionTier}
                      </Badge>
                    </TableCell>
                    <TableCell>{tenant._count.customers}</TableCell>
                    <TableCell>{tenant._count.users}</TableCell>
                    <TableCell>{tenant._count.jobs}</TableCell>
                    <TableCell>{tenant._count.invoices}</TableCell>
                    <TableCell>
                      <Badge
                        variant={getStripeStatusColor(
                          tenant.stripeConnectStatus
                        )}
                        className="text-xs"
                      >
                        {tenant.stripeConnectStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {formatDistanceToNow(new Date(tenant.createdAt), {
                        addSuffix: true,
                      })}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            Page {tenants.page} of {totalPages} (showing{" "}
            {Math.min(limit, tenants.items.length)} of {tenants.total})
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
