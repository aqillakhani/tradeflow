"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EQUIPMENT_TYPE_LABELS } from "@/lib/constants";
import { Plus, Pencil, Trash2, Wrench } from "lucide-react";
import { EquipmentFormModal } from "./EquipmentFormModal";

interface EquipmentListProps {
  customerId: string;
}

export function EquipmentList({ customerId }: EquipmentListProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const utils = api.useUtils();
  const { data: currentUser } = api.user.getCurrent.useQuery();
  const { data: equipment, isLoading } =
    api.equipment.listByCustomer.useQuery({ customerId });

  const deleteMutation = api.equipment.delete.useMutation({
    onSuccess: () => {
      toast.success("Equipment deleted");
      utils.equipment.listByCustomer.invalidate({ customerId });
      utils.customer.getById.invalidate({ id: customerId });
      setDeleteId(null);
    },
    onError: (err) => toast.error(err.message),
  });

  const canManage =
    currentUser?.role === "OWNER" || currentUser?.role === "OFFICE_MANAGER";
  const canDelete = currentUser?.role === "OWNER";

  if (isLoading) {
    return <Skeleton className="h-48 w-full" />;
  }

  const editItem = equipment?.find((e) => e.id === editId);
  const deleteItem = equipment?.find((e) => e.id === deleteId);

  return (
    <div className="space-y-4">
      {canManage && (
        <div className="flex justify-end">
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Equipment
          </Button>
        </div>
      )}

      {!equipment || equipment.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Wrench className="h-8 w-8 text-gray-300 mb-2" />
            <p className="text-gray-500">No equipment on file.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {equipment.map((item) => {
            const isWarrantyExpired =
              item.warrantyExpiration &&
              new Date(item.warrantyExpiration) < new Date();

            return (
              <Card key={item.id}>
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {EQUIPMENT_TYPE_LABELS[item.equipmentType] ??
                          item.equipmentType}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {[item.brand, item.model].filter(Boolean).join(" ") ||
                          "No brand/model"}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      {canManage && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditId(item.id)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteId(item.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 space-y-1 text-sm text-gray-600">
                    {item.serialNumber && (
                      <p>
                        <span className="text-gray-400">S/N:</span>{" "}
                        {item.serialNumber}
                      </p>
                    )}
                    {item.installDate && (
                      <p>
                        <span className="text-gray-400">Installed:</span>{" "}
                        {new Date(item.installDate).toLocaleDateString()}
                      </p>
                    )}
                    {item.warrantyExpiration && (
                      <p className="flex items-center gap-1">
                        <span className="text-gray-400">Warranty:</span>{" "}
                        {new Date(
                          item.warrantyExpiration
                        ).toLocaleDateString()}
                        {isWarrantyExpired ? (
                          <Badge variant="destructive" className="text-xs">
                            Expired
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            Active
                          </Badge>
                        )}
                      </p>
                    )}
                    {item.lastServiceDate && (
                      <p>
                        <span className="text-gray-400">Last Service:</span>{" "}
                        {new Date(item.lastServiceDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>

                  {item.notes && (
                    <p className="mt-2 text-sm text-gray-500 truncate">
                      {item.notes}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      <EquipmentFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        customerId={customerId}
      />

      {/* Edit Modal */}
      {editId && editItem && (
        <EquipmentFormModal
          open={!!editId}
          onClose={() => setEditId(null)}
          customerId={customerId}
          editData={{
            id: editItem.id,
            equipmentType: editItem.equipmentType,
            brand: editItem.brand,
            model: editItem.model,
            serialNumber: editItem.serialNumber,
            installDate: editItem.installDate
              ? new Date(editItem.installDate)
              : null,
            warrantyExpiration: editItem.warrantyExpiration
              ? new Date(editItem.warrantyExpiration)
              : null,
            lastServiceDate: editItem.lastServiceDate
              ? new Date(editItem.lastServiceDate)
              : null,
            notes: editItem.notes,
          }}
        />
      )}

      {/* Delete Dialog */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Equipment</DialogTitle>
            <DialogDescription>
              Delete{" "}
              <strong>
                {deleteItem
                  ? `${EQUIPMENT_TYPE_LABELS[deleteItem.equipmentType]} ${deleteItem.brand ?? ""} ${deleteItem.model ?? ""}`
                  : "this equipment"}
              </strong>
              ? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() =>
                deleteId && deleteMutation.mutate({ id: deleteId })
              }
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
