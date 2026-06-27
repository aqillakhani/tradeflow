"use client";

import { useState } from "react";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { UserPlus } from "lucide-react";
import { UsersList } from "@/components/users/UsersList";
import { InviteUserModal } from "@/components/users/InviteUserModal";
import { EditUserModal } from "@/components/users/EditUserModal";

export default function UsersPage() {
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const { data: currentUser, isLoading } = api.user.getCurrent.useQuery();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (currentUser?.role !== "OWNER") {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Only the Owner can manage team members.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Team</h1>
        <Button onClick={() => setInviteOpen(true)}>
          <UserPlus className="mr-2 h-4 w-4" />
          Invite Member
        </Button>
      </div>

      <UsersList
        currentUserId={currentUser.id}
        onEdit={(id) => setEditUserId(id)}
      />

      <InviteUserModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
      />

      {editUserId && (
        <EditUserModal
          userId={editUserId}
          open={!!editUserId}
          onClose={() => setEditUserId(null)}
        />
      )}
    </div>
  );
}
