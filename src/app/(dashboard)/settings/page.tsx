"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CompanyForm } from "@/components/settings/CompanyForm";
import { WorkflowList } from "@/components/settings/WorkflowList";
import { IntegrationsPanel } from "@/components/settings/IntegrationsPanel";
import { api } from "@/lib/trpc";
import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsPage() {
  const { data: currentUser, isLoading } = api.user.getCurrent.useQuery();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (currentUser?.role !== "OWNER") {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">
          Only the Owner can access company settings.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Settings</h1>

      <Tabs defaultValue="company">
        <TabsList>
          <TabsTrigger value="company">Company</TabsTrigger>
          <TabsTrigger value="workflows">Workflows</TabsTrigger>
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
        </TabsList>

        <TabsContent value="company" className="mt-4">
          <CompanyForm />
        </TabsContent>

        <TabsContent value="workflows" className="mt-4">
          <WorkflowList />
        </TabsContent>

        <TabsContent value="integrations" className="mt-4">
          <IntegrationsPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
