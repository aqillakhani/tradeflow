"use client";

import { useState } from "react";
import { Providers } from "@/components/providers";
import { AppSidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { MobileSidebar } from "@/components/layout/MobileSidebar";
import { api } from "@/lib/trpc";

function DashboardShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: currentUser } = api.user.getCurrent.useQuery(undefined, {
    retry: false,
  });

  const userRole = currentUser?.role ?? "TECHNICIAN";

  return (
    <div className="flex h-screen bg-gray-50">
      <AppSidebar userRole={userRole} />
      <MobileSidebar
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        userRole={userRole}
      />

      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <DashboardShell>{children}</DashboardShell>
    </Providers>
  );
}
