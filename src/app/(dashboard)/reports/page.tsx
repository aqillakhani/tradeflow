"use client";

import { Suspense, useMemo, useState } from "react";
import { api } from "@/lib/trpc";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { format, parseISO } from "date-fns";
import {
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  JOB_STATUS_LABELS,
  JOB_TYPE_LABELS,
  CUSTOMER_SOURCE_LABELS,
} from "@/lib/constants";

const CHART_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
];

function formatCurrency(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatTimeHM(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

// Revenue Tab Content
function RevenueTabContent() {
  const [days, setDays] = useState(30);

  const { data: revenueOverview, isLoading: revenueLoading } =
    api.reports.revenueOverview.useQuery({ days });
  const { data: revenueByType, isLoading: typeLoading } =
    api.reports.revenueByJobType.useQuery();
  const { data: revenueByTech, isLoading: techLoading } =
    api.reports.revenueByTechnician.useQuery();

  const chartDataFormatted = useMemo(() => {
    if (!revenueOverview?.chartData) return [];
    return revenueOverview.chartData.map((item) => ({
      ...item,
      date: format(parseISO(item.date), "MMM d"),
    }));
  }, [revenueOverview?.chartData]);

  const typeChartData = useMemo(() => {
    if (!revenueByType) return [];
    return revenueByType
      .map((item) => ({
        name: JOB_TYPE_LABELS[item.type] || item.type,
        value: item.revenue,
      }))
      .sort((a, b) => b.value - a.value);
  }, [revenueByType]);

  const techChartData = useMemo(() => {
    if (!revenueByTech) return [];
    return revenueByTech
      .map((item) => ({
        name: item.name,
        revenue: item.revenue,
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);
  }, [revenueByTech]);

  const avgJobValue = useMemo(() => {
    if (!revenueOverview || chartDataFormatted.length === 0) return 0;
    return revenueOverview.totalRevenue / chartDataFormatted.length;
  }, [revenueOverview, chartDataFormatted.length]);

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium text-gray-700">Time Period</div>
        <Select
          value={days.toString()}
          onValueChange={(val) => {
            if (val) setDays(parseInt(val));
          }}
        >
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
            <SelectItem value="365">Last year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              Total Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            {revenueLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold">
                {formatCurrency(revenueOverview?.totalRevenue ?? 0)}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              Avg Job Value
            </CardTitle>
          </CardHeader>
          <CardContent>
            {revenueLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold">
                {formatCurrency(avgJobValue)}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {revenueLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="flex items-center gap-2">
                <div
                  className={`text-2xl font-bold ${
                    (revenueOverview?.trend ?? 0) >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {(revenueOverview?.trend ?? 0) >= 0 ? "+" : ""}
                  {(revenueOverview?.trend ?? 0).toFixed(1)}%
                </div>
                {(revenueOverview?.trend ?? 0) >= 0 ? (
                  <ArrowUp className="h-5 w-5 text-green-600" />
                ) : (
                  <ArrowDown className="h-5 w-5 text-red-600" />
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Revenue Over Time Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Revenue Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          {revenueLoading ? (
            <Skeleton className="h-80 w-full" />
          ) : chartDataFormatted.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartDataFormatted}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip
                  formatter={(value: any) => formatCurrency(value)}
                  labelFormatter={(label) => `${label}`}
                />
                <Bar dataKey="amount" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-80 text-gray-400">
              No data available
            </div>
          )}
        </CardContent>
      </Card>

      {/* Revenue by Type Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Revenue by Job Type</CardTitle>
        </CardHeader>
        <CardContent>
          {typeLoading ? (
            <Skeleton className="h-80 w-full" />
          ) : typeChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={typeChartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
                  }
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {typeChartData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => formatCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-80 text-gray-400">
              No data available
            </div>
          )}
        </CardContent>
      </Card>

      {/* Revenue by Technician Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Revenue by Technician</CardTitle>
        </CardHeader>
        <CardContent>
          {techLoading ? (
            <Skeleton className="h-80 w-full" />
          ) : techChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={techChartData}
                layout="vertical"
                margin={{ left: 100, right: 30 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip
                  formatter={(value: any) => formatCurrency(value)}
                  labelFormatter={(label) => `${label}`}
                />
                <Bar dataKey="revenue" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-80 text-gray-400">
              No data available
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Jobs Tab Content
function JobsTabContent() {
  const [days, setDays] = useState(30);

  const { data: jobMetrics, isLoading: metricsLoading } =
    api.reports.jobMetrics.useQuery({ days });

  const statusChartData = useMemo(() => {
    if (!jobMetrics?.byStatus) return [];
    return jobMetrics.byStatus
      .map((item) => ({
        name: JOB_STATUS_LABELS[item.status] || item.status,
        value: item.count,
      }))
      .sort((a, b) => b.value - a.value);
  }, [jobMetrics?.byStatus]);

  const typeChartData = useMemo(() => {
    if (!jobMetrics?.byType) return [];
    return jobMetrics.byType
      .map((item) => ({
        name: JOB_TYPE_LABELS[item.type] || item.type,
        count: item.count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [jobMetrics?.byType]);

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium text-gray-700">Time Period</div>
        <Select
          value={days.toString()}
          onValueChange={(val) => {
            if (val) setDays(parseInt(val));
          }}
        >
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
            <SelectItem value="365">Last year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              Total Jobs
            </CardTitle>
          </CardHeader>
          <CardContent>
            {metricsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl font-bold">
                {jobMetrics?.total ?? 0}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              Completed
            </CardTitle>
          </CardHeader>
          <CardContent>
            {metricsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl font-bold">
                {jobMetrics?.completed ?? 0}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              Cancellation Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            {metricsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl font-bold">
                {(jobMetrics?.cancellationRate ?? 0).toFixed(1)}%
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              Avg Completion Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            {metricsLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold">
                {formatTimeHM(jobMetrics?.avgCompletionMin ?? 0)}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Jobs by Status Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Jobs by Status</CardTitle>
        </CardHeader>
        <CardContent>
          {metricsLoading ? (
            <Skeleton className="h-80 w-full" />
          ) : statusChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusChartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
                  }
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {statusChartData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-80 text-gray-400">
              No data available
            </div>
          )}
        </CardContent>
      </Card>

      {/* Jobs by Type Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Jobs by Type</CardTitle>
        </CardHeader>
        <CardContent>
          {metricsLoading ? (
            <Skeleton className="h-80 w-full" />
          ) : typeChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={typeChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-80 text-gray-400">
              No data available
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Technicians Tab Content
function TechniciansTabContent() {
  const { data: revenueByTech, isLoading: techLoading } =
    api.reports.revenueByTechnician.useQuery();

  const sortedTechs = useMemo(() => {
    if (!revenueByTech) return [];
    return [...revenueByTech].sort((a, b) => b.revenue - a.revenue);
  }, [revenueByTech]);

  const [sortBy, setSortBy] = useState<"revenue" | "jobs">("revenue");

  const displayTechs = useMemo(() => {
    const techs = [...sortedTechs];
    if (sortBy === "jobs") {
      techs.sort((a, b) => b.jobsCompleted - a.jobsCompleted);
    } else {
      techs.sort((a, b) => b.revenue - a.revenue);
    }
    return techs;
  }, [sortedTechs, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium text-gray-700">Sort by</div>
        <Select value={sortBy} onValueChange={(val: any) => setSortBy(val)}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="revenue">Revenue (Highest)</SelectItem>
            <SelectItem value="jobs">Jobs Completed (Most)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Technician Performance</CardTitle>
        </CardHeader>
        <CardContent>
          {techLoading ? (
            <Skeleton className="h-96 w-full" />
          ) : displayTechs.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead
                      className="cursor-pointer"
                      onClick={() => setSortBy("jobs")}
                    >
                      Jobs Completed
                    </TableHead>
                    <TableHead
                      className="cursor-pointer text-right"
                      onClick={() => setSortBy("revenue")}
                    >
                      Revenue
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayTechs.map((tech) => (
                    <TableRow key={tech.id}>
                      <TableCell className="font-medium">{tech.name}</TableCell>
                      <TableCell>{tech.jobsCompleted}</TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(tech.revenue)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex items-center justify-center h-96 text-gray-400">
              No data available
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Leads Tab Content
function LeadsTabContent() {
  const { data: leadSourceROI, isLoading: leadsLoading } =
    api.reports.leadSourceROI.useQuery();

  const displayLeads = useMemo(() => {
    if (!leadSourceROI) return [];
    return [...leadSourceROI].sort((a, b) => b.value - a.value);
  }, [leadSourceROI]);

  const getConversionRateColor = (rate: number): string => {
    if (rate > 30) return "bg-green-50";
    if (rate >= 10) return "bg-yellow-50";
    return "bg-red-50";
  };

  const getConversionRateBadgeColor = (rate: number): "default" | "secondary" | "destructive" | "outline" => {
    if (rate > 30) return "default";
    if (rate >= 10) return "secondary";
    return "destructive";
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Lead Source ROI</CardTitle>
        </CardHeader>
        <CardContent>
          {leadsLoading ? (
            <Skeleton className="h-96 w-full" />
          ) : displayLeads.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Source</TableHead>
                    <TableHead>Leads</TableHead>
                    <TableHead>Won</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Conversion Rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayLeads.map((lead) => (
                    <TableRow
                      key={lead.source}
                      className={getConversionRateColor(lead.conversionRate)}
                    >
                      <TableCell className="font-medium">
                        {CUSTOMER_SOURCE_LABELS[lead.source] || lead.source}
                      </TableCell>
                      <TableCell>{lead.leads}</TableCell>
                      <TableCell>{lead.won}</TableCell>
                      <TableCell>{formatCurrency(lead.value)}</TableCell>
                      <TableCell>
                        <Badge variant={getConversionRateBadgeColor(lead.conversionRate)}>
                          {lead.conversionRate.toFixed(1)}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex items-center justify-center h-96 text-gray-400">
              No data available
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Invoices Tab Content
function InvoicesTabContent() {
  const { data: invoiceAging, isLoading: agingLoading } =
    api.reports.invoiceAging.useQuery();

  const agingBuckets = [
    {
      key: "current",
      label: "Current",
      color: "bg-green-50 border-green-200",
      badgeColor: "bg-green-100 text-green-800",
    },
    {
      key: "days30",
      label: "0-30 Days",
      color: "bg-blue-50 border-blue-200",
      badgeColor: "bg-blue-100 text-blue-800",
    },
    {
      key: "days60",
      label: "31-60 Days",
      color: "bg-yellow-50 border-yellow-200",
      badgeColor: "bg-yellow-100 text-yellow-800",
    },
    {
      key: "days90",
      label: "61-90 Days",
      color: "bg-orange-50 border-orange-200",
      badgeColor: "bg-orange-100 text-orange-800",
    },
    {
      key: "days90plus",
      label: "90+ Days",
      color: "bg-red-50 border-red-200",
      badgeColor: "bg-red-100 text-red-800",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Aging Buckets */}
      <div className="grid gap-4 sm:grid-cols-5">
        {agingBuckets.map((bucket) => (
          <Card key={bucket.key} className={bucket.color}>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-gray-600 uppercase">
                {bucket.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {agingLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold">
                  {formatCurrency(
                    invoiceAging?.[bucket.key as keyof typeof invoiceAging] ?? 0
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Total Outstanding */}
      <Card className="border-2 border-red-300 bg-red-50">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-red-900">
            Total Outstanding
          </CardTitle>
        </CardHeader>
        <CardContent>
          {agingLoading ? (
            <Skeleton className="h-12 w-48" />
          ) : (
            <div className="text-4xl font-bold text-red-600">
              {formatCurrency(invoiceAging?.totalOutstanding ?? 0)}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invoice Aging Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Aging Summary</CardTitle>
        </CardHeader>
        <CardContent>
          {agingLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <div className="space-y-4">
              {agingBuckets.map((bucket) => {
                const amount =
                  invoiceAging?.[bucket.key as keyof typeof invoiceAging] ?? 0;
                const percentage =
                  (invoiceAging?.totalOutstanding ?? 0) > 0
                    ? (amount / (invoiceAging?.totalOutstanding ?? 1)) * 100
                    : 0;

                return (
                  <div key={bucket.key} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-700">
                        {bucket.label}
                      </span>
                      <span className="text-gray-900">
                        {formatCurrency(amount)}
                      </span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${bucket.badgeColor}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Main Page
function ReportsPageContent() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">
          Business intelligence and performance metrics
        </p>
      </div>

      <Tabs defaultValue="revenue" className="space-y-4">
        <TabsList>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="jobs">Jobs</TabsTrigger>
          <TabsTrigger value="technicians">Technicians</TabsTrigger>
          <TabsTrigger value="leads">Leads</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
        </TabsList>

        <TabsContent value="revenue" className="space-y-4">
          <RevenueTabContent />
        </TabsContent>

        <TabsContent value="jobs" className="space-y-4">
          <JobsTabContent />
        </TabsContent>

        <TabsContent value="technicians" className="space-y-4">
          <TechniciansTabContent />
        </TabsContent>

        <TabsContent value="leads" className="space-y-4">
          <LeadsTabContent />
        </TabsContent>

        <TabsContent value="invoices" className="space-y-4">
          <InvoicesTabContent />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <ReportsPageContent />
    </Suspense>
  );
}
