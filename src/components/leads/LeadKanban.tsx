"use client";

import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { api } from "@/lib/trpc";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  LEAD_STATUSES_ORDERED,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_COLORS,
} from "@/lib/constants";
import { LeadColumn } from "./LeadColumn";

export interface LeadData {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  status: string;
  source: string;
  estimatedValue: number | null;
  followUpDate: Date | string | null;
  assignedToId: string | null;
  customerId: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  customer: { id: string; firstName: string; lastName: string } | null;
  assignedTo: { id: string; name: string } | null;
  _count?: { notes: number };
}

interface LeadKanbanProps {
  leads: LeadData[];
  onLeadClick: (leadId: string) => void;
}

export function LeadKanban({ leads, onLeadClick }: LeadKanbanProps) {
  const utils = api.useUtils();
  const statusMutation = api.lead.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Lead status updated");
      utils.lead.list.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) return;

    const leadId = String(active.id);
    const targetStatus = String(over.id);

    // Parse the card ID (should be "card-{leadId}")
    const cardId = String(active.id);
    if (cardId.startsWith("card-")) {
      const actualLeadId = cardId.slice(5);
      statusMutation.mutate({
        id: actualLeadId,
        status: targetStatus as "NEW" | "CONTACTED" | "ESTIMATE_SENT" | "FOLLOW_UP" | "WON" | "LOST",
      });
    }
  };

  return (
    <DndContext onDragEnd={handleDragEnd} sensors={sensors}>
      <div className="grid grid-cols-1 lg:grid-cols-6 gap-4 overflow-x-auto pb-4">
        {LEAD_STATUSES_ORDERED.map((status) => {
          const statusLeads = leads.filter((lead) => lead.status === status);
          const count = statusLeads.length;

          return (
            <div
              key={status}
              className="flex-shrink-0 min-w-full lg:min-w-0 lg:flex-1"
            >
              {/* Column Header */}
              <div className="mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-sm">
                    {LEAD_STATUS_LABELS[status]}
                  </h3>
                  <Badge variant="secondary" className="ml-auto">
                    {count}
                  </Badge>
                </div>
              </div>

              {/* Droppable Column */}
              <LeadColumn
                status={status}
                leads={statusLeads}
                onLeadClick={onLeadClick}
              />
            </div>
          );
        })}
      </div>
    </DndContext>
  );
}
