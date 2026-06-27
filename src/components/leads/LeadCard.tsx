"use client";

import { useDraggable } from "@dnd-kit/core";
import { format, formatDistanceToNow, isPast } from "date-fns";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  CUSTOMER_SOURCE_LABELS,
  LEAD_STATUS_COLORS,
  LEAD_STATUS_LABELS,
} from "@/lib/constants";
import { MessageCircle } from "lucide-react";
import type { LeadData } from "./LeadKanban";

interface LeadCardProps {
  lead: LeadData;
  onClick: () => void;
}

export function LeadCard({ lead, onClick }: LeadCardProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `card-${lead.id}`,
  });

  const followUpPast =
    lead.followUpDate && isPast(new Date(lead.followUpDate));

  // Emergency styling: WON = green left border, LOST = red left border
  const borderColor =
    lead.status === "WON"
      ? "border-l-4 border-l-green-500"
      : lead.status === "LOST"
        ? "border-l-4 border-l-red-500"
        : "";

  return (
    <Card
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={cn(
        "p-3 cursor-move hover:shadow-md transition-shadow",
        borderColor,
        isDragging && "opacity-50"
      )}
    >
      {/* Customer/Lead Name */}
      <div className="mb-2">
        <h4 className="font-semibold text-sm text-gray-900">
          {lead.firstName} {lead.lastName}
        </h4>
        {lead.customer && (
          <p className="text-xs text-gray-500">
            {lead.customer.firstName} {lead.customer.lastName}
          </p>
        )}
      </div>

      {/* Source Badge */}
      <div className="mb-2">
        <Badge variant="outline" className="text-xs">
          {CUSTOMER_SOURCE_LABELS[lead.source] || lead.source}
        </Badge>
      </div>

      {/* Estimated Value */}
      {lead.estimatedValue && (
        <p className="text-sm font-medium text-green-700 mb-2">
          ${(lead.estimatedValue / 100).toLocaleString()}
        </p>
      )}

      {/* Follow-up Date */}
      {lead.followUpDate && (
        <p
          className={cn(
            "text-xs mb-2",
            followUpPast ? "text-orange-600 font-medium" : "text-gray-500"
          )}
        >
          Follow-up: {format(new Date(lead.followUpDate), "MMM d")}
        </p>
      )}

      {/* Assigned User */}
      {lead.assignedTo && (
        <p className="text-xs text-gray-600 mb-2">
          Assigned to: {lead.assignedTo.name}
        </p>
      )}

      {/* Notes Count Badge */}
      {lead._count && lead._count.notes > 0 && (
        <div className="flex items-center gap-1 text-xs text-gray-500 pt-2 border-t">
          <MessageCircle className="h-3 w-3" />
          <span>{lead._count.notes} notes</span>
        </div>
      )}
    </Card>
  );
}
