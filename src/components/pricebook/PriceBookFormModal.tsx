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
import {
  PRICEBOOK_CATEGORY_LABELS,
  PRICEBOOK_TRADE_LABELS,
} from "@/lib/constants";

const CATEGORY_VALUES = ["SERVICE", "LABOR", "MATERIAL", "BUNDLE"] as const;
const TRADE_VALUES = ["HVAC", "PLUMBING", "ELECTRICAL", "GENERAL"] as const;

const priceBookSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  description: z.string().max(1000).optional(),
  category: z.enum(CATEGORY_VALUES),
  tradeCategory: z.enum(TRADE_VALUES),
  unitPrice: z.number().nonnegative("Price must be positive"),
  unitCost: z.number().nonnegative("Cost must be positive"),
  durationMinutes: z.number().nonnegative("Duration must be positive").optional(),
  taxRate: z.number().min(0).max(100),
  sku: z.string().max(100).optional(),
});

type PriceBookFormValues = z.infer<typeof priceBookSchema>;

interface PriceBookFormModalProps {
  open: boolean;
  onClose: () => void;
  editData?: {
    id: string;
    name: string;
    description: string | null;
    category: string;
    tradeCategory: string;
    unitPrice: number;
    unitCost: number;
    durationMinutes: number | null;
    taxRate: number;
    sku: string | null;
    isActive: boolean;
  };
}

export function PriceBookFormModal({
  open,
  onClose,
  editData,
}: PriceBookFormModalProps) {
  const utils = api.useUtils();
  const isEdit = !!editData;

  const form = useForm<PriceBookFormValues>({
    resolver: zodResolver(priceBookSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "SERVICE",
      tradeCategory: "HVAC",
      unitPrice: 0,
      unitCost: 0,
      durationMinutes: undefined,
      taxRate: 0,
      sku: "",
    },
  });

  useEffect(() => {
    if (editData) {
      form.reset({
        name: editData.name,
        description: editData.description ?? "",
        category: editData.category as PriceBookFormValues["category"],
        tradeCategory: editData.tradeCategory as PriceBookFormValues["tradeCategory"],
        unitPrice: editData.unitPrice,
        unitCost: editData.unitCost,
        durationMinutes: editData.durationMinutes ?? undefined,
        taxRate: editData.taxRate,
        sku: editData.sku ?? "",
      });
    } else {
      form.reset();
    }
  }, [editData, form]);

  const createMutation = api.pricebook.create.useMutation({
    onSuccess: () => {
      toast.success("Item created");
      utils.pricebook.list.invalidate();
      form.reset();
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = api.pricebook.update.useMutation({
    onSuccess: () => {
      toast.success("Item updated");
      utils.pricebook.list.invalidate();
      utils.pricebook.getById.invalidate();
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  function onSubmit(values: PriceBookFormValues) {
    const data = {
      name: values.name,
      description: values.description || undefined,
      category: values.category,
      tradeCategory: values.tradeCategory,
      unitPrice: values.unitPrice,
      unitCost: values.unitCost,
      durationMinutes: values.durationMinutes || undefined,
      taxRate: values.taxRate,
      sku: values.sku || undefined,
    };

    if (isEdit && editData) {
      updateMutation.mutate({ id: editData.id, data });
    } else {
      createMutation.mutate(data);
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;
  const selectedCategory = form.watch("category");

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Item" : "Add Item"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="name">Name *</Label>
              <Input id="name" {...form.register("name")} />
              {form.formState.errors.name && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                {...form.register("description")}
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select
                value={form.watch("category")}
                onValueChange={(val) =>
                  form.setValue("category", val as PriceBookFormValues["category"])
                }
              >
                <SelectTrigger id="category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PRICEBOOK_CATEGORY_LABELS).map(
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
              <Label htmlFor="tradeCategory">Trade *</Label>
              <Select
                value={form.watch("tradeCategory")}
                onValueChange={(val) =>
                  form.setValue(
                    "tradeCategory",
                    val as PriceBookFormValues["tradeCategory"]
                  )
                }
              >
                <SelectTrigger id="tradeCategory">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PRICEBOOK_TRADE_LABELS).map(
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
              <Label htmlFor="unitPrice">Price *</Label>
              <Input
                id="unitPrice"
                type="number"
                step="0.01"
                {...form.register("unitPrice", { valueAsNumber: true })}
              />
              {form.formState.errors.unitPrice && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.unitPrice.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="unitCost">Cost</Label>
              <Input
                id="unitCost"
                type="number"
                step="0.01"
                {...form.register("unitCost", { valueAsNumber: true })}
              />
            </div>

            {selectedCategory === "SERVICE" && (
              <div className="space-y-2">
                <Label htmlFor="durationMinutes">Duration (minutes)</Label>
                <Input
                  id="durationMinutes"
                  type="number"
                  {...form.register("durationMinutes", { valueAsNumber: true })}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="taxRate">Tax Rate (%)</Label>
              <Input
                id="taxRate"
                type="number"
                step="0.01"
                {...form.register("taxRate", { valueAsNumber: true })}
              />
            </div>

            {selectedCategory === "MATERIAL" && (
              <div className="space-y-2">
                <Label htmlFor="sku">SKU</Label>
                <Input id="sku" {...form.register("sku")} />
              </div>
            )}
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
                  : "Add Item"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
