"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { InvoiceList } from "@/components/invoices/InvoiceList";
import { Plus, Search } from "lucide-react";

const createInvoiceSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  jobId: z.string().optional(),
  notes: z.string().max(500).optional(),
  dueDate: z.string().optional(),
});

type CreateInvoiceForm = z.infer<typeof createInvoiceSchema>;

interface CustomerSearchResult {
  id: string;
  firstName: string;
  lastName: string;
  city?: string | null;
  state?: string | null;
}

function InvoicesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [createOpen, setCreateOpen] = useState(
    () => searchParams.get("new") === "true"
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [page, setPage] = useState(1);

  const form = useForm<CreateInvoiceForm>({
    resolver: zodResolver(createInvoiceSchema),
    defaultValues: {
      customerId: "",
      jobId: "",
      notes: "",
      dueDate: "",
    },
  });

  // Customer search
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerResults, setCustomerResults] = useState<
    CustomerSearchResult[]
  >([]);
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerSearchResult | null>(null);

  const { data: customers } = api.customer.list.useQuery(
    {
      page: 1,
      limit: 10,
      search: customerSearch || undefined,
    },
    { enabled: customerSearch.length > 0 && !selectedCustomer }
  );

  const { data: currentUser } = api.user.getCurrent.useQuery();
  const canManage =
    currentUser?.role === "OWNER" || currentUser?.role === "OFFICE_MANAGER";

  // Handle customer search results
  useEffect(() => {
    if (customers?.items) {
      setCustomerResults(
        customers.items as unknown as CustomerSearchResult[]
      );
    }
  }, [customers]);

  // Handle customer selection
  const handleSelectCustomer = (customer: CustomerSearchResult) => {
    setSelectedCustomer(customer);
    form.setValue("customerId", customer.id);
    setCustomerSearch("");
    setCustomerResults([]);
  };

  // Create invoice mutation
  const createMutation = api.invoice.create.useMutation({
    onSuccess: (invoice) => {
      toast.success("Invoice created");
      form.reset();
      setSelectedCustomer(null);
      setCreateOpen(false);
      router.push(`/invoices/${invoice.id}`);
    },
    onError: (err) => toast.error(err.message),
  });

  function onSubmit(values: CreateInvoiceForm) {
    const data = {
      customerId: values.customerId,
      jobId: values.jobId || undefined,
      notes: values.notes || undefined,
      dueDate: values.dueDate
        ? new Date(values.dueDate).toISOString()
        : undefined,
    };

    createMutation.mutate(data as any);
  }

  const isPending = createMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
        {canManage && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create Invoice
          </Button>
        )}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search by invoice #, customer..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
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
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="SENT">Sent</SelectItem>
              <SelectItem value="VIEWED">Viewed</SelectItem>
              <SelectItem value="PARTIALLY_PAID">Partially Paid</SelectItem>
              <SelectItem value="PAID">Paid</SelectItem>
              <SelectItem value="OVERDUE">Overdue</SelectItem>
              <SelectItem value="VOID">Void</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <InvoiceList
        search={search}
        status={statusFilter || undefined}
        page={page}
        onPageChange={setPage}
      />

      {/* Create Invoice Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Invoice</DialogTitle>
            <DialogDescription>
              Create a new invoice and add line items
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Customer Search */}
            <div className="space-y-2">
              <Label htmlFor="customer-search">Customer *</Label>
              {!selectedCustomer ? (
                <div className="relative">
                  <Input
                    id="customer-search"
                    placeholder="Search customers..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    className="mb-2"
                  />
                  {customerResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 z-10 border rounded-md bg-white shadow-md max-h-48 overflow-y-auto">
                      {customerResults.map((customer) => (
                        <button
                          key={customer.id}
                          type="button"
                          className="w-full px-3 py-2 text-left hover:bg-gray-100 border-b last:border-b-0"
                          onClick={() => handleSelectCustomer(customer)}
                        >
                          <div className="font-medium text-sm">
                            {customer.firstName} {customer.lastName}
                          </div>
                          {customer.city && (
                            <div className="text-xs text-gray-500">
                              {customer.city}
                              {customer.state && `, ${customer.state}`}
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 p-2 border rounded-md bg-blue-50">
                  <span className="flex-1 font-medium text-sm">
                    {selectedCustomer.firstName} {selectedCustomer.lastName}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedCustomer(null);
                      form.setValue("customerId", "");
                    }}
                  >
                    Change
                  </Button>
                </div>
              )}
              {form.formState.errors.customerId && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.customerId.message}
                </p>
              )}
            </div>

            {/* Due Date */}
            <div className="space-y-2">
              <Label htmlFor="dueDate">Due Date</Label>
              <Input
                id="dueDate"
                type="date"
                {...form.register("dueDate")}
              />
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                {...form.register("notes")}
                rows={3}
                placeholder="Invoice notes..."
              />
            </div>

            <div className="flex justify-end gap-2 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Creating..." : "Create Invoice"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function InvoicesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <InvoicesContent />
    </Suspense>
  );
}
