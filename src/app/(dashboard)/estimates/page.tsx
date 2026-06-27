"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ESTIMATE_STATUS_LABELS, MANAGER_ROLES } from "@/lib/constants";
import { EstimateList } from "@/components/estimates/EstimateList";
import { Plus } from "lucide-react";
import { format } from "date-fns";

export default function EstimatesPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null
  );
  const [isGoodBetterBest, setIsGoodBetterBest] = useState(false);
  const [notes, setNotes] = useState("");
  const [validUntil, setValidUntil] = useState("");

  const { data: currentUser } = api.user.getCurrent.useQuery();
  const { data: customers, isLoading: customersLoading } =
    api.customer.list.useQuery(
      { page: 1, limit: 100, search: "" },
      { enabled: createOpen }
    );

  const utils = api.useUtils();
  const createMutation = api.estimate.create.useMutation({
    onSuccess: (estimate) => {
      toast.success("Estimate created");
      utils.estimate.list.invalidate();
      setCreateOpen(false);
      resetForm();
      router.push(`/estimates/${estimate.id}`);
    },
    onError: (err) => toast.error(err.message),
  });

  const canCreate =
    currentUser && MANAGER_ROLES.includes(currentUser.role as any);

  function resetForm() {
    setSelectedCustomerId(null);
    setIsGoodBetterBest(false);
    setNotes("");
    setValidUntil("");
  }

  function handleCreate() {
    if (!selectedCustomerId) {
      toast.error("Please select a customer");
      return;
    }

    createMutation.mutate({
      customerId: selectedCustomerId,
      isGoodBetterBest,
      notes: notes || undefined,
      validUntil: validUntil ? new Date(validUntil) : undefined,
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Estimates</h1>
        {canCreate && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create Estimate
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="search">Search</Label>
          <Input
            id="search"
            placeholder="Search by estimate # or customer..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select value={status} onValueChange={(val) => {
            setStatus(val || "");
            setPage(1);
          }}>
            <SelectTrigger id="status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All statuses</SelectItem>
              {Object.entries(ESTIMATE_STATUS_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Estimates List */}
      <EstimateList
        search={search}
        status={status}
        page={page}
        onPageChange={setPage}
      />

      {/* Create Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Estimate</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="customer">Customer *</Label>
              <Select
                value={selectedCustomerId ?? ""}
                onValueChange={setSelectedCustomerId}
              >
                <SelectTrigger id="customer">
                  <SelectValue placeholder="Select a customer..." />
                </SelectTrigger>
                <SelectContent>
                  {customers?.items.map((customer) => (
                    <SelectItem key={customer.id} value={customer.id}>
                      {customer.firstName} {customer.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="gbb"
                checked={isGoodBetterBest}
                onChange={(e) => setIsGoodBetterBest(e.target.checked)}
                className="rounded border-gray-300"
              />
              <Label htmlFor="gbb" className="mb-0 cursor-pointer">
                Good-Better-Best pricing
              </Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any notes about this estimate..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="validUntil">Valid Until (optional)</Label>
              <Input
                id="validUntil"
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreate}
                disabled={
                  createMutation.isPending || !selectedCustomerId
                }
              >
                {createMutation.isPending ? "Creating..." : "Create"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
