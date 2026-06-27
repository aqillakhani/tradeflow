"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Search, Upload } from "lucide-react";
import { CustomerList } from "@/components/customers/CustomerList";
import { CustomerFormModal } from "@/components/customers/CustomerFormModal";
import { ImportCSVModal } from "@/components/customers/ImportCSVModal";
import { CUSTOMER_SOURCE_LABELS } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";

function CustomersContent() {
  const searchParams = useSearchParams();
  const [createOpen, setCreateOpen] = useState(
    () => searchParams.get("new") === "true"
  );
  const [importOpen, setImportOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<string>("");
  const [page, setPage] = useState(1);

  const { data: currentUser } = api.user.getCurrent.useQuery();
  const canManage =
    currentUser?.role === "OWNER" || currentUser?.role === "OFFICE_MANAGER";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
        {canManage && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="mr-2 h-4 w-4" />
              Import CSV
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Customer
            </Button>
          </div>
        )}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <Select
          value={sourceFilter}
          onValueChange={(val) => {
            setSourceFilter(!val || val === "ALL" ? "" : val);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="All Sources" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Sources</SelectItem>
            {Object.entries(CUSTOMER_SOURCE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <CustomerList
        search={search}
        source={sourceFilter || undefined}
        page={page}
        onPageChange={setPage}
      />

      <CustomerFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />

      <ImportCSVModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
      />
    </div>
  );
}

export default function CustomersPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <CustomersContent />
    </Suspense>
  );
}
