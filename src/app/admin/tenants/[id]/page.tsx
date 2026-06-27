"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { ChevronLeft, AlertCircle } from "lucide-react";

function DetailSkeleton() {
  return (
    <div className="space-y-8">
      {/* Header Skeleton */}
      <div className="flex items-center gap-4">
        <Skeleton className="h-8 w-8 rounded" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>

      {/* Stats Skeleton */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>

      {/* Table Skeleton */}
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10 rounded" />
        ))}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  format = "text",
}: {
  label: string;
  value: number;
  format?: "text" | "currency";
}) {
  const formattedValue =
    format === "currency"
      ? `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
      : value.toLocaleString();

  return (
    <Card>
      <CardHeader>
        <CardDescription className="text-sm">{label}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-gray-900">
          {formattedValue}
        </div>
      </CardContent>
    </Card>
  );
}

const getRoleColor = (role: string) => {
  switch (role) {
    case "OWNER":
      return "default";
    case "ADMIN":
      return "secondary";
    case "MEMBER":
      return "outline";
    default:
      return "outline";
  }
};

export default function TenantDetailPage() {
  const params = useParams();
  const tenantId = Array.isArray(params.id) ? params.id[0] : params.id ?? "";

  const { data: tenant, isLoading } = api.admin.tenantDetail.useQuery({
    id: tenantId,
  });

  if (isLoading || !tenant) {
    return <DetailSkeleton />;
  }

  return (
    <div className="space-y-8">
      {/* Back Button & Header */}
      <div>
        <Link
          href="/admin/tenants"
          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium mb-4"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Tenants
        </Link>

        <div className="flex items-center gap-3 mt-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{tenant.name}</h1>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="outline">{tenant.tradeType}</Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Users" value={tenant.users.length} />
        <StatCard label="Customers" value={tenant._count.customers} />
        <StatCard label="Jobs" value={tenant._count.jobs} />
        <StatCard label="Estimates" value={tenant._count.estimates} />
        <StatCard label="Invoices" value={tenant._count.invoices} />
        <StatCard
          label="Payment Volume"
          value={tenant.paymentVolume}
          format="currency"
        />
      </div>

      {/* Users Section */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Users</h2>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="border-b">
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenant.users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2 text-gray-500">
                        <AlertCircle className="w-5 h-5" />
                        <p>No users found</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  tenant.users.map((user) => (
                    <TableRow key={user.id} className="border-b">
                      <TableCell>
                        <span className="font-medium text-gray-900">
                          {user.name || "Unknown"}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {user.email}
                      </TableCell>
                      <TableCell>
                        <Badge variant={getRoleColor(user.role)}>
                          {user.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={user.isActive ? "default" : "outline"}
                          className="text-xs"
                        >
                          {user.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Impersonation Section */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Admin Actions
        </h2>
        <Card>
          <CardContent className="pt-6">
            <Button disabled size="lg" variant="outline">
              Impersonate (Coming Soon)
            </Button>
            <p className="text-sm text-gray-600 mt-2">
              Temporarily switch to this tenant's account for testing and
              support.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
