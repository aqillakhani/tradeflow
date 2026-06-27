"use client";

import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { LeadCard } from "./LeadCard";
import type { LeadData } from "./LeadKanban";

interface LeadColumnProps {
  status: string;
  leads: LeadData[];
  onLeadClick: (leadId: string) => void;
}

export function LeadColumn({ status, leads, onLeadClick }: LeadColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "space-y-2 rounded-lg border p-3 min-h-96 bg-gray-50",
        isOver && "bg-blue-50 border-blue-300"
      )}
    >
      {leads.length === 0 ? (
        <p className="text-center text-sm text-gray-400 py-8">
          No leads
        </p>
      ) : (
        leads.map((lead) => (
          <LeadCard
            key={lead.id}
            lead={lead}
            onClick={() => onLeadClick(lead.id)}
          />
        ))
      )}
    </div>
  );
}
