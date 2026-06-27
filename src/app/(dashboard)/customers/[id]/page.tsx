"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { CUSTOMER_SOURCE_LABELS } from "@/lib/constants";
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Pencil,
  Trash2,
} from "lucide-react";
import { CustomerFormModal } from "@/components/customers/CustomerFormModal";
import { EquipmentList } from "@/components/equipment/EquipmentList";

export default function CustomerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const customerId = params.id as string;

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: currentUser } = api.user.getCurrent.useQuery();
  const { data: customer, isLoading } = api.customer.getById.useQuery({
    id: customerId,
  });

  const deleteMutation = api.customer.delete.useMutation({
    onSuccess: () => {
      toast.success("Customer deleted");
      router.push("/customers");
    },
    onError: (err) => toast.error(err.message),
  });

  const canManage =
    currentUser?.role === "OWNER" || currentUser?.role === "OFFICE_MANAGER";
  const canDelete = currentUser?.role === "OWNER";

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <p className="text-gray-500">Customer not found.</p>
        <Button variant="link" onClick={() => router.push("/customers")}>
          Back to Customers
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/customers")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {customer.firstName} {customer.lastName}
            </h1>
            <p className="text-sm text-gray-500">
              Customer since{" "}
              {new Date(customer.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {canManage && (
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Button>
          )}
          {canDelete && (
            <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          )}
        </div>
      </div>

      {/* Profile Card */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {customer.email && (
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-gray-400" />
                <a
                  href={`mailto:${customer.email}`}
                  className="text-sm text-blue-600 hover:underline"
                >
                  {customer.email}
                </a>
              </div>
            )}
            {customer.phone && (
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-gray-400" />
                <a
                  href={`tel:${customer.phone}`}
                  className="text-sm text-blue-600 hover:underline"
                >
                  {customer.phone}
                </a>
              </div>
            )}
            {(customer.street || customer.city) && (
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-700">
                  {[customer.street, customer.city, customer.state, customer.zip]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </div>
            )}
          </div>

          <Separator className="my-4" />

          <div className="flex flex-wrap gap-4 text-sm">
            <div>
              <span className="text-gray-500">Source: </span>
              <Badge variant="outline">
                {CUSTOMER_SOURCE_LABELS[customer.source] ?? customer.source}
              </Badge>
            </div>
            {customer.tags.length > 0 && (
              <div className="flex items-center gap-1">
                <span className="text-gray-500">Tags: </span>
                {customer.tags.map((tag) => (
                  <Badge key={tag} variant="secondary">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {customer.notes && (
            <>
              <Separator className="my-4" />
              <div>
                <p className="text-sm text-gray-500 mb-1">Notes</p>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">
                  {customer.notes}
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Tabs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Equipment ({customer.equipment.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <EquipmentList customerId={customerId} />
        </CardContent>
      </Card>

      {/* Edit Modal */}
      <CustomerFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editData={
          customer
            ? {
                id: customer.id,
                firstName: customer.firstName,
                lastName: customer.lastName,
                email: customer.email,
                phone: customer.phone,
                street: customer.street,
                city: customer.city,
                state: customer.state,
                zip: customer.zip,
                notes: customer.notes,
                tags: customer.tags,
                source: customer.source,
              }
            : undefined
        }
      />

      {/* Delete Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Customer</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <strong>
                {customer.firstName} {customer.lastName}
              </strong>
              ? This will also delete all their equipment records. This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate({ id: customer.id })}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete Customer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
