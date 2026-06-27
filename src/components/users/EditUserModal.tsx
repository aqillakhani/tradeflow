"use client";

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
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/trpc";
import { ROLE_LABELS } from "@/lib/constants";

const editSchema = z.object({
  role: z.enum(["OWNER", "OFFICE_MANAGER", "DISPATCHER", "TECHNICIAN"]),
  isActive: z.boolean(),
  hourlyRate: z.number().min(0).optional(),
});

type EditFormValues = z.infer<typeof editSchema>;

interface EditUserModalProps {
  userId: string;
  open: boolean;
  onClose: () => void;
}

export function EditUserModal({ userId, open, onClose }: EditUserModalProps) {
  const utils = api.useUtils();
  const { data: user, isLoading } = api.user.getById.useQuery(
    { id: userId },
    { enabled: open }
  );

  const form = useForm<EditFormValues>({
    resolver: zodResolver(editSchema),
    values: user
      ? {
          role: user.role,
          isActive: user.isActive,
          hourlyRate: user.hourlyRate ?? undefined,
        }
      : undefined,
  });

  const updateMutation = api.user.update.useMutation({
    onSuccess: () => {
      toast.success("Team member updated");
      utils.user.list.invalidate();
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  function onSubmit(values: EditFormValues) {
    updateMutation.mutate({ id: userId, ...values });
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Team Member</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={user?.name ?? ""} disabled />
            </div>

            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={user?.email ?? ""} disabled />
            </div>

            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                value={form.watch("role")}
                onValueChange={(val) =>
                  form.setValue("role", val as EditFormValues["role"])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(
                    Object.entries(ROLE_LABELS) as [string, string][]
                  ).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="hourlyRate">Hourly Rate ($)</Label>
              <Input
                id="hourlyRate"
                type="number"
                step="0.01"
                min="0"
                {...form.register("hourlyRate", { valueAsNumber: true })}
                placeholder="0.00"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isActive"
                checked={form.watch("isActive")}
                onChange={(e) => form.setValue("isActive", e.target.checked)}
                className="rounded border-gray-300"
              />
              <Label htmlFor="isActive">Active</Label>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
