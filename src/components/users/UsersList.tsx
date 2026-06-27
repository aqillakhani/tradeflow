"use client";

import { toast } from "sonner";
import { api } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ROLE_LABELS } from "@/lib/constants";
import { Pencil, UserMinus } from "lucide-react";
import { useState } from "react";

interface UsersListProps {
  currentUserId: string;
  onEdit: (id: string) => void;
}

export function UsersList({ currentUserId, onEdit }: UsersListProps) {
  const utils = api.useUtils();
  const { data: users, isLoading } = api.user.list.useQuery();
  const [removeId, setRemoveId] = useState<string | null>(null);

  const removeMutation = api.user.remove.useMutation({
    onSuccess: () => {
      toast.success("Team member deactivated");
      utils.user.list.invalidate();
      setRemoveId(null);
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) {
    return <Skeleton className="h-48 w-full" />;
  }

  const userToRemove = users?.find((u) => u.id === removeId);

  return (
    <>
      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-24">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users?.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <Badge variant="outline">
                    {ROLE_LABELS[user.role as keyof typeof ROLE_LABELS] ??
                      user.role}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={user.isActive ? "default" : "secondary"}
                  >
                    {user.isActive ? "Active" : "Inactive"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEdit(user.id)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    {user.id !== currentUserId && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setRemoveId(user.id)}
                      >
                        <UserMinus className="h-4 w-4 text-red-500" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {(!users || users.length === 0) && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-gray-500">
                  No team members found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Remove Confirmation Dialog */}
      <Dialog open={!!removeId} onOpenChange={() => setRemoveId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate Team Member</DialogTitle>
            <DialogDescription>
              Are you sure you want to deactivate{" "}
              <strong>{userToRemove?.name}</strong>? They will no longer be able
              to access the system.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRemoveId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={removeMutation.isPending}
              onClick={() => removeId && removeMutation.mutate({ id: removeId })}
            >
              {removeMutation.isPending ? "Removing..." : "Deactivate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
