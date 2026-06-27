"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import { AgreementList } from "@/components/agreements/AgreementList";
import { AgreementFormModal } from "@/components/agreements/AgreementFormModal";
import { AGREEMENT_STATUS_LABELS } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";

function AgreementsContent() {
  const searchParams = useSearchParams();
  const [createOpen, setCreateOpen] = useState(
    () => searchParams.get("new") === "true"
  );
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [page, setPage] = useState(1);

  const { data: currentUser } = api.user.getCurrent.useQuery();
  const canManage =
    currentUser?.role === "OWNER" || currentUser?.role === "OFFICE_MANAGER";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Agreements</h1>
        {canManage && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create Agreement
          </Button>
        )}
      </div>

      {/* Status Filter */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Select
          value={statusFilter}
          onValueChange={(val) => {
            setStatusFilter(!val || val === "ALL" ? "" : val);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Statuses</SelectItem>
            {Object.entries(AGREEMENT_STATUS_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <AgreementList
        status={statusFilter || undefined}
        page={page}
        onPageChange={setPage}
      />

      <AgreementFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </div>
  );
}

export default function AgreementsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <AgreementsContent />
    </Suspense>
  );
}
