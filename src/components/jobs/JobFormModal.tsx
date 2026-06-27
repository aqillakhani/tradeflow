"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/trpc";
import {
  JOB_TYPE_LABELS,
  JOB_PRIORITY_LABELS,
  TIME_WINDOW_LABELS,
} from "@/lib/constants";

const jobSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  jobType: z.string().min(1, "Job type is required"),
  priority: z.string().min(1, "Priority is required"),
  description: z.string().max(2000).optional(),
  address: z.string().max(200).optional(),
  addressCity: z.string().max(100).optional(),
  addressState: z.string().max(2).optional(),
  addressZip: z.string().max(10).optional(),
  scheduledDate: z.string().optional(),
  scheduledTimeWindow: z.string().optional(),
  estimatedDurationMin: z.number().int().positive().min(1),
  equipmentId: z.string().optional(),
  assignedTechIds: z.array(z.string()).optional(),
});

type JobFormValues = z.infer<typeof jobSchema>;

interface JobFormModalProps {
  open: boolean;
  onClose: () => void;
}

interface CustomerSearchResult {
  id: string;
  firstName: string;
  lastName: string;
  street?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
}

export function JobFormModal({ open, onClose }: JobFormModalProps) {
  const utils = api.useUtils();
  const form = useForm<JobFormValues>({
    resolver: zodResolver(jobSchema),
    defaultValues: {
      customerId: "",
      jobType: "",
      priority: "NORMAL",
      description: "",
      address: "",
      addressCity: "",
      addressState: "",
      addressZip: "",
      scheduledDate: "",
      scheduledTimeWindow: "MORNING",
      estimatedDurationMin: 60,
      equipmentId: "",
      assignedTechIds: [],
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

    // Pre-fill address fields from customer
    form.setValue("address", customer.street || "");
    form.setValue("addressCity", customer.city || "");
    form.setValue("addressState", customer.state || "");
    form.setValue("addressZip", customer.zip || "");
  };

  // Technicians
  const { data: users } = api.user.list.useQuery();
  const technicians = users?.filter((u) => u.role === "TECHNICIAN") ?? [];

  // Mutations
  const createMutation = api.job.create.useMutation({
    onSuccess: () => {
      toast.success("Job created");
      utils.job.list.invalidate();
      form.reset();
      setSelectedCustomer(null);
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  function onSubmit(values: JobFormValues) {
    const data = {
      customerId: values.customerId,
      jobType: values.jobType,
      priority: values.priority,
      description: values.description || undefined,
      address: values.address || undefined,
      addressCity: values.addressCity || undefined,
      addressState: values.addressState || undefined,
      addressZip: values.addressZip || undefined,
      scheduledDate: values.scheduledDate
        ? new Date(values.scheduledDate).toISOString()
        : undefined,
      scheduledTimeWindow: values.scheduledTimeWindow || undefined,
      estimatedDurationMin: values.estimatedDurationMin,
      equipmentId: values.equipmentId || undefined,
      assignedTechIds: values.assignedTechIds,
    };

    createMutation.mutate(data as any);
  }

  const isPending = createMutation.isPending;
  const selectedTechIds = form.watch("assignedTechIds") ?? [];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Job</DialogTitle>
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

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Job Type */}
            <div className="space-y-2">
              <Label>Job Type *</Label>
              <Select
                value={form.watch("jobType") || ""}
                onValueChange={(val) => form.setValue("jobType", val as any)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(JOB_TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.jobType && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.jobType.message}
                </p>
              )}
            </div>

            {/* Priority */}
            <div className="space-y-2">
              <Label>Priority *</Label>
              <Select
                value={form.watch("priority") || ""}
                onValueChange={(val) => form.setValue("priority", val as any)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(JOB_PRIORITY_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.priority && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.priority.message}
                </p>
              )}
            </div>

            {/* Scheduled Date */}
            <div className="space-y-2">
              <Label htmlFor="scheduledDate">Scheduled Date</Label>
              <Input
                id="scheduledDate"
                type="date"
                {...form.register("scheduledDate")}
              />
            </div>

            {/* Time Window */}
            <div className="space-y-2">
              <Label>Time Window</Label>
              <Select
                value={form.watch("scheduledTimeWindow") || ""}
                onValueChange={(val) =>
                  form.setValue("scheduledTimeWindow", val as any)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TIME_WINDOW_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Estimated Duration */}
            <div className="space-y-2">
              <Label htmlFor="estimatedDurationMin">Estimated Duration (min)</Label>
              <Input
                id="estimatedDurationMin"
                type="number"
                min="15"
                step="15"
                {...form.register("estimatedDurationMin", {
                  valueAsNumber: true,
                })}
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...form.register("description")}
              rows={3}
              placeholder="Job details and notes..."
            />
          </div>

          {/* Address Fields */}
          <div className="space-y-3 border-t pt-4">
            <h3 className="font-medium text-sm">Address</h3>
            <div className="space-y-2">
              <Label htmlFor="address">Street Address</Label>
              <Input id="address" {...form.register("address")} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="addressCity">City</Label>
                <Input id="addressCity" {...form.register("addressCity")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="addressState">State</Label>
                <Input
                  id="addressState"
                  {...form.register("addressState")}
                  maxLength={2}
                  placeholder="TX"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="addressZip">Zip</Label>
                <Input
                  id="addressZip"
                  {...form.register("addressZip")}
                  placeholder="75001"
                />
              </div>
            </div>
          </div>

          {/* Technicians */}
          <div className="space-y-3 border-t pt-4">
            <h3 className="font-medium text-sm">Assign Technicians</h3>
            <div className="grid gap-2">
              {technicians.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No technicians available
                </p>
              ) : (
                technicians.map((tech) => (
                  <label
                    key={tech.id}
                    className="flex items-center gap-2 p-2 border rounded-md hover:bg-gray-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedTechIds.includes(tech.id)}
                      onChange={(e) => {
                        const newIds = e.target.checked
                          ? [...selectedTechIds, tech.id]
                          : selectedTechIds.filter((id) => id !== tech.id);
                        form.setValue("assignedTechIds", newIds);
                      }}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm font-medium">{tech.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Creating..." : "Create Job"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
