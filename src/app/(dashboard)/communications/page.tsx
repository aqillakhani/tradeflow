"use client";

import { Suspense, useState } from "react";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Plus, Search } from "lucide-react";
import { CommunicationTimeline } from "@/components/communications/CommunicationTimeline";
import { SendMessageModal } from "@/components/communications/SendMessageModal";
import { LogCallModal } from "@/components/communications/LogCallModal";
import { COMMUNICATION_TYPE_LABELS } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";

function CommunicationsContent() {
  const [messageOpen, setMessageOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data: currentUser } = api.user.getCurrent.useQuery();
  const canManage =
    currentUser?.role === "OWNER" || currentUser?.role === "OFFICE_MANAGER";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Communications</h1>
        {canManage && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setCallOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Log Call
            </Button>
            <Button onClick={() => setMessageOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Send Message
            </Button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search by customer name..."
            value={customerSearch}
            onChange={(e) => {
              setCustomerSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <Select
          value={typeFilter}
          onValueChange={(val) => {
            setTypeFilter(!val || val === "ALL" ? "" : val);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Types</SelectItem>
            {Object.entries(COMMUNICATION_TYPE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <CommunicationTimeline
        type={typeFilter || undefined}
        customerSearch={customerSearch || undefined}
        page={page}
        onPageChange={setPage}
      />

      <SendMessageModal
        open={messageOpen}
        onClose={() => setMessageOpen(false)}
      />

      <LogCallModal open={callOpen} onClose={() => setCallOpen(false)} />
    </div>
  );
}

export default function CommunicationsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <CommunicationsContent />
    </Suspense>
  );
}
