"use client";

import { useEffect } from "react";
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
import { CUSTOMER_SOURCE_LABELS } from "@/lib/constants";
import { AlertTriangle } from "lucide-react";

const SOURCE_VALUES = [
  "GOOGLE",
  "YELP",
  "ANGI",
  "REFERRAL",
  "WEBSITE",
  "PHONE",
  "WALK_IN",
  "REPEAT",
  "OTHER",
] as const;

const customerSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(100),
  lastName: z.string().min(1, "Last name is required").max(100),
  email: z.string().email("Invalid email").or(z.literal("")).optional(),
  phone: z.string().max(20).optional(),
  street: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(2).optional(),
  zip: z.string().max(10).optional(),
  notes: z.string().max(2000).optional(),
  tags: z.string().optional(),
  source: z.enum(SOURCE_VALUES),
});

type CustomerFormValues = z.infer<typeof customerSchema>;

interface CustomerFormModalProps {
  open: boolean;
  onClose: () => void;
  editData?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
    street: string | null;
    city: string | null;
    state: string | null;
    zip: string | null;
    notes: string | null;
    tags: string[];
    source: string;
  };
}

export function CustomerFormModal({
  open,
  onClose,
  editData,
}: CustomerFormModalProps) {
  const utils = api.useUtils();
  const isEdit = !!editData;

  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      street: "",
      city: "",
      state: "",
      zip: "",
      notes: "",
      tags: "",
      source: "OTHER",
    },
  });

  useEffect(() => {
    if (editData) {
      form.reset({
        firstName: editData.firstName,
        lastName: editData.lastName,
        email: editData.email ?? "",
        phone: editData.phone ?? "",
        street: editData.street ?? "",
        city: editData.city ?? "",
        state: editData.state ?? "",
        zip: editData.zip ?? "",
        notes: editData.notes ?? "",
        tags: editData.tags.join(", "),
        source: editData.source as CustomerFormValues["source"],
      });
    } else {
      form.reset();
    }
  }, [editData, form]);

  // Duplicate detection
  const emailValue = form.watch("email");
  const phoneValue = form.watch("phone");

  const shouldCheckDuplicate =
    open &&
    (!!emailValue || !!phoneValue) &&
    ((emailValue?.includes("@") ?? false) || (phoneValue?.length ?? 0) >= 7);

  const { data: dupCheck } = api.customer.checkDuplicate.useQuery(
    {
      email: emailValue || undefined,
      phone: phoneValue || undefined,
      excludeId: editData?.id,
    },
    { enabled: shouldCheckDuplicate }
  );

  const createMutation = api.customer.create.useMutation({
    onSuccess: () => {
      toast.success("Customer created");
      utils.customer.list.invalidate();
      form.reset();
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = api.customer.update.useMutation({
    onSuccess: () => {
      toast.success("Customer updated");
      utils.customer.list.invalidate();
      utils.customer.getById.invalidate();
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  function onSubmit(values: CustomerFormValues) {
    const tags = values.tags
      ? values.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    const data = {
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email || "",
      phone: values.phone || "",
      street: values.street,
      city: values.city,
      state: values.state,
      zip: values.zip,
      notes: values.notes,
      tags,
      source: values.source,
    };

    if (isEdit && editData) {
      updateMutation.mutate({ id: editData.id, data });
    } else {
      createMutation.mutate(data);
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Customer" : "Add Customer"}
          </DialogTitle>
        </DialogHeader>

        {dupCheck?.isDuplicate && dupCheck.match && (
          <div className="flex items-start gap-2 rounded-md border border-yellow-200 bg-yellow-50 p-3 text-sm">
            <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5" />
            <div>
              <p className="font-medium text-yellow-800">
                Possible duplicate found
              </p>
              <p className="text-yellow-700">
                {dupCheck.match.firstName} {dupCheck.match.lastName} —{" "}
                {dupCheck.match.email ?? dupCheck.match.phone}
              </p>
            </div>
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name *</Label>
              <Input id="firstName" {...form.register("firstName")} />
              {form.formState.errors.firstName && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.firstName.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name *</Label>
              <Input id="lastName" {...form.register("lastName")} />
              {form.formState.errors.lastName && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.lastName.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" {...form.register("email")} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" {...form.register("phone")} />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="street">Street Address</Label>
              <Input id="street" {...form.register("street")} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input id="city" {...form.register("city")} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  {...form.register("state")}
                  maxLength={2}
                  placeholder="TX"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="zip">Zip</Label>
                <Input id="zip" {...form.register("zip")} placeholder="75001" />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Source</Label>
              <Select
                value={form.watch("source")}
                onValueChange={(val) =>
                  form.setValue("source", val as CustomerFormValues["source"])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CUSTOMER_SOURCE_LABELS).map(
                    ([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input
                id="tags"
                {...form.register("tags")}
                placeholder="VIP, residential"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                {...form.register("notes")}
                rows={3}
                placeholder="Any important notes about this customer..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? "Saving..."
                : isEdit
                  ? "Save Changes"
                  : "Add Customer"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
