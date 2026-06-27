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
import { EQUIPMENT_TYPE_LABELS } from "@/lib/constants";

const equipmentSchema = z.object({
  equipmentType: z.enum([
    "FURNACE",
    "AC_UNIT",
    "HEAT_PUMP",
    "WATER_HEATER",
    "BOILER",
    "THERMOSTAT",
    "DUCTWORK",
    "AIR_HANDLER",
    "MINI_SPLIT",
    "OTHER",
  ]),
  brand: z.string().max(100).optional(),
  model: z.string().max(100).optional(),
  serialNumber: z.string().max(100).optional(),
  installDate: z.string().optional(),
  warrantyExpiration: z.string().optional(),
  lastServiceDate: z.string().optional(),
  notes: z.string().max(2000).optional(),
});

type EquipmentFormValues = z.infer<typeof equipmentSchema>;

interface EquipmentFormModalProps {
  open: boolean;
  onClose: () => void;
  customerId: string;
  editData?: {
    id: string;
    equipmentType: string;
    brand: string | null;
    model: string | null;
    serialNumber: string | null;
    installDate: Date | null;
    warrantyExpiration: Date | null;
    lastServiceDate: Date | null;
    notes: string | null;
  };
}

function dateToInputValue(date: Date | null): string {
  if (!date) return "";
  return new Date(date).toISOString().split("T")[0];
}

export function EquipmentFormModal({
  open,
  onClose,
  customerId,
  editData,
}: EquipmentFormModalProps) {
  const utils = api.useUtils();
  const isEdit = !!editData;

  const form = useForm<EquipmentFormValues>({
    resolver: zodResolver(equipmentSchema),
    defaultValues: {
      equipmentType: "OTHER",
      brand: "",
      model: "",
      serialNumber: "",
      installDate: "",
      warrantyExpiration: "",
      lastServiceDate: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (editData) {
      form.reset({
        equipmentType: editData.equipmentType as EquipmentFormValues["equipmentType"],
        brand: editData.brand ?? "",
        model: editData.model ?? "",
        serialNumber: editData.serialNumber ?? "",
        installDate: dateToInputValue(editData.installDate),
        warrantyExpiration: dateToInputValue(editData.warrantyExpiration),
        lastServiceDate: dateToInputValue(editData.lastServiceDate),
        notes: editData.notes ?? "",
      });
    } else {
      form.reset();
    }
  }, [editData, form]);

  const createMutation = api.equipment.create.useMutation({
    onSuccess: () => {
      toast.success("Equipment added");
      utils.equipment.listByCustomer.invalidate({ customerId });
      utils.customer.getById.invalidate({ id: customerId });
      form.reset();
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = api.equipment.update.useMutation({
    onSuccess: () => {
      toast.success("Equipment updated");
      utils.equipment.listByCustomer.invalidate({ customerId });
      utils.customer.getById.invalidate({ id: customerId });
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  function onSubmit(values: EquipmentFormValues) {
    const data = {
      equipmentType: values.equipmentType,
      brand: values.brand || undefined,
      model: values.model || undefined,
      serialNumber: values.serialNumber || undefined,
      installDate: values.installDate
        ? new Date(values.installDate)
        : undefined,
      warrantyExpiration: values.warrantyExpiration
        ? new Date(values.warrantyExpiration)
        : undefined,
      lastServiceDate: values.lastServiceDate
        ? new Date(values.lastServiceDate)
        : undefined,
      notes: values.notes || undefined,
    };

    if (isEdit && editData) {
      updateMutation.mutate({ id: editData.id, data });
    } else {
      createMutation.mutate({ ...data, customerId });
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Equipment" : "Add Equipment"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Equipment Type *</Label>
            <Select
              value={form.watch("equipmentType")}
              onValueChange={(val) =>
                form.setValue(
                  "equipmentType",
                  val as EquipmentFormValues["equipmentType"]
                )
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(EQUIPMENT_TYPE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="brand">Brand</Label>
              <Input
                id="brand"
                {...form.register("brand")}
                placeholder="Carrier, Lennox, etc."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="model">Model</Label>
              <Input
                id="model"
                {...form.register("model")}
                placeholder="Model number"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="serialNumber">Serial Number</Label>
              <Input
                id="serialNumber"
                {...form.register("serialNumber")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="installDate">Install Date</Label>
              <Input
                id="installDate"
                type="date"
                {...form.register("installDate")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="warrantyExpiration">Warranty Expiration</Label>
              <Input
                id="warrantyExpiration"
                type="date"
                {...form.register("warrantyExpiration")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastServiceDate">Last Service Date</Label>
              <Input
                id="lastServiceDate"
                type="date"
                {...form.register("lastServiceDate")}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              {...form.register("notes")}
              rows={2}
              placeholder="Any notes about this equipment..."
            />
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
                  : "Add Equipment"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
