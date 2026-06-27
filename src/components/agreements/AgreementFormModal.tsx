"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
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
import { api } from "@/lib/trpc";
import { BILLING_FREQUENCY_LABELS } from "@/lib/constants";
import { Search } from "lucide-react";

const BILLING_FREQUENCIES = ["MONTHLY", "QUARTERLY", "ANNUAL"] as const;
const RENEWAL_TYPES = ["AUTO", "MANUAL"] as const;

const agreementSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  name: z.string().min(1, "Agreement name is required").max(200),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  renewalType: z.enum(RENEWAL_TYPES),
  price: z.number().positive("Price must be positive"),
  billingFrequency: z.enum(BILLING_FREQUENCIES),
  visitsIncluded: z.number().int().positive("Visits must be positive"),
  benefits: z.string().max(2000).optional(),
  notes: z.string().max(2000).optional(),
});

type AgreementFormValues = z.infer<typeof agreementSchema>;

interface AgreementFormModalProps {
  open: boolean;
  onClose: () => void;
}

interface CustomerSearchResult {
  id: string;
  firstName: string;
  lastName: string;
}

export function AgreementFormModal({ open, onClose }: AgreementFormModalProps) {
  const router = useRouter();
  const utils = api.useUtils();
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerResults, setCustomerResults] = useState<
    CustomerSearchResult[]
  >([]);
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerSearchResult | null>(null);

  const form = useForm<AgreementFormValues>({
    resolver: zodResolver(agreementSchema),
    defaultValues: {
      customerId: "",
      name: "",
      startDate: "",
      endDate: "",
      renewalType: "AUTO",
      price: 0,
      billingFrequency: "MONTHLY",
      visitsIncluded: 4,
      benefits: "",
      notes: "",
    },
  });

  const { data: customers } = api.customer.list.useQuery(
    {
      page: 1,
      limit: 10,
      search: customerSearch || undefined,
    },
    { enabled: customerSearch.length > 0 }
  );

  useEffect(() => {
    if (customers) {
      setCustomerResults(customers.items);
    }
  }, [customers]);

  const createMutation = api.agreement.create.useMutation({
    onSuccess: (data) => {
      toast.success("Agreement created");
      utils.agreement.list.invalidate();
      form.reset();
      setSelectedCustomer(null);
      setCustomerSearch("");
      router.push(`/agreements/${data.id}`);
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleSubmit = form.handleSubmit((data) => {
    if (!selectedCustomer) {
      toast.error("Please select a customer");
      return;
    }

    createMutation.mutate({
      customerId: selectedCustomer.id,
      name: data.name,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      renewalType: data.renewalType,
      price: data.price,
      billingFrequency: data.billingFrequency,
      visitsIncluded: data.visitsIncluded,
      benefits: data.benefits || undefined,
      notes: data.notes || undefined,
      coveredEquipmentIds: [],
    });
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create Agreement</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Customer Select */}
          <div className="space-y-2">
            <Label htmlFor="customer">Customer</Label>
            {selectedCustomer ? (
              <div className="flex items-center justify-between p-2 border rounded-md bg-gray-50">
                <span className="font-medium">
                  {selectedCustomer.firstName} {selectedCustomer.lastName}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedCustomer(null);
                    setCustomerSearch("");
                    form.setValue("customerId", "");
                  }}
                >
                  Clear
                </Button>
              </div>
            ) : (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search customers..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className="pl-9"
                />
                {customerResults.length > 0 && (
                  <div className="absolute z-10 mt-1 w-full border rounded-md bg-white shadow-lg">
                    {customerResults.map((customer) => (
                      <button
                        key={customer.id}
                        type="button"
                        className="w-full px-3 py-2 text-left hover:bg-gray-100 border-b last:border-b-0"
                        onClick={() => {
                          setSelectedCustomer(customer);
                          form.setValue("customerId", customer.id);
                          setCustomerSearch("");
                          setCustomerResults([]);
                        }}
                      >
                        {customer.firstName} {customer.lastName}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Agreement Name</Label>
            <Input
              id="name"
              placeholder="e.g., Annual HVAC Maintenance"
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="text-sm text-red-600">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                {...form.register("startDate")}
              />
              {form.formState.errors.startDate && (
                <p className="text-sm text-red-600">
                  {form.formState.errors.startDate.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                {...form.register("endDate")}
              />
              {form.formState.errors.endDate && (
                <p className="text-sm text-red-600">
                  {form.formState.errors.endDate.message}
                </p>
              )}
            </div>
          </div>

          {/* Renewal Type */}
          <div className="space-y-2">
            <Label htmlFor="renewalType">Renewal Type</Label>
            <Select
              value={form.watch("renewalType")}
              onValueChange={(val) =>
                form.setValue("renewalType", val as typeof RENEWAL_TYPES[number])
              }
            >
              <SelectTrigger id="renewalType">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="AUTO">Auto Renew</SelectItem>
                <SelectItem value="MANUAL">Manual Renew</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Price & Billing */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="price">Price</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                placeholder="0.00"
                {...form.register("price", { valueAsNumber: true })}
              />
              {form.formState.errors.price && (
                <p className="text-sm text-red-600">
                  {form.formState.errors.price.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="billingFrequency">Billing</Label>
              <Select
                value={form.watch("billingFrequency")}
                onValueChange={(val) =>
                  form.setValue(
                    "billingFrequency",
                    val as typeof BILLING_FREQUENCIES[number]
                  )
                }
              >
                <SelectTrigger id="billingFrequency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BILLING_FREQUENCIES.map((freq) => (
                    <SelectItem key={freq} value={freq}>
                      {BILLING_FREQUENCY_LABELS[freq]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Visits */}
          <div className="space-y-2">
            <Label htmlFor="visitsIncluded">Visits Included</Label>
            <Input
              id="visitsIncluded"
              type="number"
              min="1"
              {...form.register("visitsIncluded", { valueAsNumber: true })}
            />
            {form.formState.errors.visitsIncluded && (
              <p className="text-sm text-red-600">
                {form.formState.errors.visitsIncluded.message}
              </p>
            )}
          </div>

          {/* Benefits */}
          <div className="space-y-2">
            <Label htmlFor="benefits">Benefits (Optional)</Label>
            <Textarea
              id="benefits"
              placeholder="Describe included benefits..."
              {...form.register("benefits")}
              rows={3}
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add internal notes..."
              {...form.register("notes")}
              rows={3}
            />
          </div>

          {/* Submit */}
          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="flex-1"
            >
              {createMutation.isPending ? "Creating..." : "Create Agreement"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
