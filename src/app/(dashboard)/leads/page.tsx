"use client";

import { useState } from "react";
import { api } from "@/lib/trpc";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CUSTOMER_SOURCE_LABELS, MANAGER_ROLES } from "@/lib/constants";
import { Plus } from "lucide-react";
import { LeadKanban } from "@/components/leads/LeadKanban";
import { LeadDetailPanel } from "@/components/leads/LeadDetailPanel";
import { LeadFormModal } from "@/components/leads/LeadFormModal";

export default function LeadsPage() {
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [detailPanelOpen, setDetailPanelOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [sourceFilter, setSourceFilter] = useState<string>("");
  const [assignedFilter, setAssignedFilter] = useState<string>("");

  const { data: currentUser } = api.user.getCurrent.useQuery();
  const { data: leads, isLoading: leadsLoading } = api.lead.list.useQuery({
    status: statusFilter ? (statusFilter as "NEW" | "CONTACTED" | "ESTIMATE_SENT" | "FOLLOW_UP" | "WON" | "LOST") : undefined,
    source: sourceFilter ? (sourceFilter as "GOOGLE" | "YELP" | "ANGI" | "REFERRAL" | "WEBSITE" | "PHONE" | "WALK_IN" | "REPEAT" | "OTHER") : undefined,
    assignedToId: assignedFilter || undefined,
  });
  const { data: stats, isLoading: statsLoading } = api.lead.sourceStats.useQuery();
  const { data: users } = api.user.list.useQuery();

  const canCreateLead =
    currentUser && MANAGER_ROLES.includes(currentUser.role);

  const handleLeadClick = (leadId: string) => {
    setSelectedLeadId(leadId);
    setDetailPanelOpen(true);
  };

  const sourceLabels = Object.entries(CUSTOMER_SOURCE_LABELS);

  return (
    <div className="flex flex-col h-full gap-4 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Lead Pipeline</h1>
          <p className="text-gray-500 mt-1">Manage and track lead progress</p>
        </div>
        {canCreateLead && (
          <Button
            onClick={() => setFormOpen(true)}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Lead
          </Button>
        )}
      </div>

      {/* Source Stats */}
      {statsLoading ? (
        <div className="flex gap-2">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-10 w-32" />
          ))}
        </div>
      ) : stats && stats.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {stats.map((stat) => (
            <Card key={stat.source} className="px-3 py-2">
              <div className="flex items-center gap-2">
                <Badge variant="secondary">
                  {CUSTOMER_SOURCE_LABELS[stat.source] || stat.source}
                </Badge>
                <span className="text-sm font-medium">
                  {stat.count} leads
                </span>
                {stat.totalValue > 0 && (
                  <span className="text-sm text-gray-500">
                    ${(stat.totalValue / 100).toLocaleString()}
                  </span>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <Select value={statusFilter} onValueChange={(val) => { if (val) setStatusFilter(val); }}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Filter by Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Statuses</SelectItem>
            <SelectItem value="NEW">New</SelectItem>
            <SelectItem value="CONTACTED">Contacted</SelectItem>
            <SelectItem value="ESTIMATE_SENT">Estimate Sent</SelectItem>
            <SelectItem value="FOLLOW_UP">Follow Up</SelectItem>
            <SelectItem value="WON">Won</SelectItem>
            <SelectItem value="LOST">Lost</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sourceFilter} onValueChange={(val) => { if (val) setSourceFilter(val); }}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Filter by Source" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Sources</SelectItem>
            {sourceLabels.map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={assignedFilter} onValueChange={(val) => { if (val) setAssignedFilter(val); }}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Filter by Assigned" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Assignments</SelectItem>
            {users?.map((user) => (
              <SelectItem key={user.id} value={user.id}>
                {user.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Kanban Board */}
      {leadsLoading ? (
        <div className="flex gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex-1 space-y-3">
              <Skeleton className="h-8 w-full" />
              {[...Array(3)].map((_, j) => (
                <Skeleton key={j} className="h-24 w-full" />
              ))}
            </div>
          ))}
        </div>
      ) : leads ? (
        <LeadKanban leads={leads} onLeadClick={handleLeadClick} />
      ) : null}

      {/* Detail Panel */}
      <LeadDetailPanel
        leadId={selectedLeadId}
        open={detailPanelOpen}
        onClose={() => {
          setDetailPanelOpen(false);
          setSelectedLeadId(null);
        }}
      />

      {/* Form Modal */}
      <LeadFormModal open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  );
}
