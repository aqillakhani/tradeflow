"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

function KPICard({
  label,
  value,
  subtitle,
}: {
  label: string;
  value: string;
  subtitle?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardDescription className="text-sm">{label}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-gray-900">{value}</div>
        {subtitle && (
          <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}

function KPISkeleton() {
  return <Skeleton className="h-24 rounded-lg" />;
}

function TableSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-10 rounded" />
      ))}
    </div>
  );
}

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

export default function AdminDashboard() {
  const { data: dashboard, isLoading: isDashboardLoading } =
    api.admin.dashboard.useQuery();

  if (isDashboardLoading || !dashboard) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-8">
            Platform Dashboard
          </h1>
        </div>

        {/* KPI Cards Skeleton */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <KPISkeleton key={i} />
          ))}
        </div>

        {/* Table Skeleton */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Recent Signups
          </h2>
          <Card>
            <CardContent className="pt-6">
              <TableSkeleton />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const avgUsersPerTenant =
    dashboard.totalTenants > 0
      ? (dashboard.totalUsers / dashboard.totalTenants).toFixed(1)
      : 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Platform Dashboard</h1>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <KPICard
          label="Total Tenants"
          value={dashboard.totalTenants.toLocaleString()}
        />
        <KPICard
          label="Total Users"
          value={dashboard.totalUsers.toLocaleString()}
        />
        <KPICard
          label="New This Month"
          value={dashboard.newTenantsThisMonth.toLocaleString()}
        />
        <KPICard
          label="Payment Volume"
          value={`$${dashboard.totalPaymentVolume.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
        />
        <KPICard
          label="Platform Fee Revenue"
          value={`$${dashboard.platformFeeRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
        />
        <KPICard
          label="Avg Users per Tenant"
          value={String(avgUsersPerTenant)}
        />
      </div>

      {/* Recent Signups */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Recent Signups
        </h2>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="border-b">
                  <TableHead>Name</TableHead>
                  <TableHead>Trade Type</TableHead>
                  <TableHead>Users</TableHead>
                  <TableHead>Jobs</TableHead>
                  <TableHead>Stripe Status</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dashboard.recentTenants.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2 text-gray-500">
                        <AlertCircle className="w-5 h-5" />
                        <p>No recent signups</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  dashboard.recentTenants.map((tenant) => (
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
                      <TableCell>{tenant._count.users}</TableCell>
                      <TableCell>{tenant._count.jobs}</TableCell>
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
      </div>
    </div>
  );
}
