"use client";

import Link from "next/link";
import { Users, Wrench, UserCog, Briefcase, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/trpc";

export default function DashboardPage() {
  const { data: tenant, isLoading: tenantLoading } =
    api.tenant.getCurrent.useQuery();
  const { data: users } = api.user.list.useQuery();
  const { data: customers } = api.customer.list.useQuery({
    page: 1,
    limit: 1,
  });
  const { data: jobMetrics } = api.reports.jobMetrics.useQuery({ days: 30 });
  const { data: revenue } = api.reports.revenueOverview.useQuery({ days: 30 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {tenantLoading ? (
            <Skeleton className="h-8 w-48" />
          ) : (
            `Welcome back, ${tenant?.name ?? "Team"}`
          )}
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Here&apos;s what&apos;s happening with your business today.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              Total Customers
            </CardTitle>
            <Users className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {customers?.total ?? 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              Team Members
            </CardTitle>
            <UserCog className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {users?.filter((u) => u.isActive).length ?? 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              Active Jobs
            </CardTitle>
            <Briefcase className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {jobMetrics?.total ?? 0}
            </div>
            <p className="text-xs text-gray-500">
              {jobMetrics?.completed ?? 0} completed this month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              Revenue (30d)
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${(revenue?.totalRevenue ?? 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </div>
            {revenue && revenue.trend !== 0 && (
              <p className={`text-xs ${revenue.trend > 0 ? "text-green-600" : "text-red-500"}`}>
                {revenue.trend > 0 ? "+" : ""}{revenue.trend.toFixed(1)}% vs previous period
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link href="/customers?new=true">
            <Button>
              <Users className="mr-2 h-4 w-4" />
              Add Customer
            </Button>
          </Link>
          <Link href="/dispatch">
            <Button variant="outline">
              <Briefcase className="mr-2 h-4 w-4" />
              Dispatch Board
            </Button>
          </Link>
          <Link href="/jobs">
            <Button variant="outline">
              <Wrench className="mr-2 h-4 w-4" />
              View Jobs
            </Button>
          </Link>
          <Link href="/reports">
            <Button variant="outline">
              <TrendingUp className="mr-2 h-4 w-4" />
              Reports
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
