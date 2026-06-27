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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/lib/trpc";
import { CUSTOMER_SOURCE_LABELS } from "@/lib/constants";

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

const leadSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(100),
  lastName: z.string().min(1, "Last name is required").max(100),
  email: z.string().email("Invalid email").or(z.literal("")).optional(),
  phone: z.string().max(20).optional(),
  source: z.enum(SOURCE_VALUES),
  estimatedValue: z.number().int().min(0).optional(),
  assignedToId: z.string().optional(),
  followUpDate: z.string().optional(),
  customerId: z.string().optional(),
});

type LeadFormValues = z.infer<typeof leadSchema>;

interface LeadFormModalProps {
  open: boolean;
  onClose: () => void;
}

export function LeadFormModal({ open, onClose }: LeadFormModalProps) {
  const utils = api.useUtils();

  const form = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      source: "OTHER",
      estimatedValue: undefined,
      assignedToId: "",
      followUpDate: "",
      customerId: "",
    },
  });

  const { data: users } = api.user.list.useQuery();

  const createMutation = api.lead.create.useMutation({
    onSuccess: () => {
      toast.success("Lead created");
      utils.lead.list.invalidate();
      utils.lead.sourceStats.invalidate();
      form.reset();
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  function onSubmit(values: LeadFormValues) {
    const data = {
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email || undefined,
      phone: values.phone || undefined,
      source: values.source,
      estimatedValue: values.estimatedValue ? values.estimatedValue * 100 : undefined,
      assignedToId: values.assignedToId || undefined,
      followUpDate: values.followUpDate
        ? new Date(values.followUpDate).toISOString()
        : undefined,
      customerId: values.customerId || undefined,
    };

    createMutation.mutate(data as any);
  }

  const isPending = createMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Lead</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Name Fields */}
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
          </div>

          {/* Contact Fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" {...form.register("email")} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" {...form.register("phone")} />
            </div>
          </div>

          {/* Source */}
          <div className="space-y-2">
            <Label>Source *</Label>
            <Select
              value={form.watch("source")}
              onValueChange={(val) =>
                form.setValue("source", val as LeadFormValues["source"])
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
            {form.formState.errors.source && (
              <p className="text-sm text-red-500">
                {form.formState.errors.source.message}
              </p>
            )}
          </div>

          {/* Estimated Value */}
          <div className="space-y-2">
            <Label htmlFor="estimatedValue">Estimated Value ($)</Label>
            <Input
              id="estimatedValue"
              type="number"
              min="0"
              step="100"
              {...form.register("estimatedValue", {
                valueAsNumber: true,
              })}
              placeholder="5000"
            />
          </div>

          {/* Assigned To */}
          <div className="space-y-2">
            <Label>Assign To</Label>
            <Select
              value={form.watch("assignedToId") || ""}
              onValueChange={(val) =>
                form.setValue("assignedToId", val || undefined)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Unassigned" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Unassigned</SelectItem>
                {users?.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Follow-up Date */}
          <div className="space-y-2">
            <Label htmlFor="followUpDate">Follow-up Date</Label>
            <Input
              id="followUpDate"
              type="date"
              {...form.register("followUpDate")}
            />
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Creating..." : "Create Lead"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
