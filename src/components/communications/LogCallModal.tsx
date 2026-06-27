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
import { api } from "@/lib/trpc";
import { Search } from "lucide-react";

const callSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  direction: z.enum(["INBOUND", "OUTBOUND"]),
  content: z.string().min(1, "Call notes are required").max(2000),
});

type CallFormValues = z.infer<typeof callSchema>;

interface LogCallModalProps {
  open: boolean;
  onClose: () => void;
}

interface CustomerSearchResult {
  id: string;
  firstName: string;
  lastName: string;
}

export function LogCallModal({ open, onClose }: LogCallModalProps) {
  const utils = api.useUtils();
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerResults, setCustomerResults] = useState<
    CustomerSearchResult[]
  >([]);
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerSearchResult | null>(null);

  const form = useForm<CallFormValues>({
    resolver: zodResolver(callSchema),
    defaultValues: {
      customerId: "",
      direction: "INBOUND",
      content: "",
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
      setCustomerResults(customers.items as any);
    }
  }, [customers]);

  const logCallMutation = api.communication.logPhoneCall.useMutation({
    onSuccess: () => {
      toast.success("Call logged");
      utils.communication.list.invalidate();
      form.reset();
      setSelectedCustomer(null);
      setCustomerSearch("");
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleSubmit = form.handleSubmit((data) => {
    if (!selectedCustomer) {
      toast.error("Please select a customer");
      return;
    }

    logCallMutation.mutate({
      customerId: selectedCustomer.id,
      content: data.content,
      direction: data.direction,
    });
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Log Phone Call</DialogTitle>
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

          {/* Direction */}
          <div className="space-y-2">
            <Label htmlFor="direction">Call Direction</Label>
            <Select
              value={form.watch("direction")}
              onValueChange={(val) =>
                form.setValue("direction", val as "INBOUND" | "OUTBOUND")
              }
            >
              <SelectTrigger id="direction">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="INBOUND">Inbound</SelectItem>
                <SelectItem value="OUTBOUND">Outbound</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="content">Call Notes</Label>
            <Textarea
              id="content"
              placeholder="Summarize what was discussed..."
              {...form.register("content")}
              rows={5}
            />
            {form.formState.errors.content && (
              <p className="text-sm text-red-600">
                {form.formState.errors.content.message}
              </p>
            )}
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
              disabled={logCallMutation.isPending}
              className="flex-1"
            >
              {logCallMutation.isPending ? "Logging..." : "Log Call"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
