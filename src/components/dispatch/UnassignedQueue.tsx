"use client";

import { useDraggable } from "@dnd-kit/core";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { JOB_TYPE_LABELS, JOB_PRIORITY_COLORS, JOB_PRIORITY_LABELS } from "@/lib/constants";
import { Clock, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

interface UnassignedJob {
  id: string;
  jobNumber: number;
  jobType: string;
  priority: string;
  description: string | null;
  estimatedDurationMin: number;
  customer: { id: string; firstName: string; lastName: string };
}

function DraggableJobCard({ job }: { job: UnassignedJob }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: `unassigned-${job.id}`, data: { job, source: "queue" } });

  const style = transform
    ? { transform: `translate(${transform.x}px, ${transform.y}px)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-md border bg-white p-3 shadow-sm cursor-grab active:cursor-grabbing transition-shadow hover:shadow-md",
        isDragging && "opacity-50 shadow-lg",
        job.priority === "EMERGENCY" && "border-l-4 border-l-red-500"
      )}
      {...listeners}
      {...attributes}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <GripVertical className="h-3.5 w-3.5 text-gray-300 shrink-0" />
            <span className="text-sm font-medium truncate">
              {job.customer.lastName}, {job.customer.firstName}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5 truncate">
            {JOB_TYPE_LABELS[job.jobType] ?? job.jobType}
          </p>
        </div>
        <Badge className={cn("text-xs shrink-0", JOB_PRIORITY_COLORS[job.priority])}>
          {JOB_PRIORITY_LABELS[job.priority] ?? job.priority}
        </Badge>
      </div>
      <div className="flex items-center gap-1 mt-2 text-xs text-gray-400">
        <Clock className="h-3 w-3" />
        <span>{job.estimatedDurationMin}min</span>
        <span className="ml-auto text-gray-300">#{String(job.jobNumber).padStart(3, "0")}</span>
      </div>
    </div>
  );
}

interface UnassignedQueueProps {
  jobs: UnassignedJob[];
}

export function UnassignedQueue({ jobs }: UnassignedQueueProps) {
  return (
    <div className="w-72 shrink-0 border-r bg-gray-50 flex flex-col">
      <div className="px-4 py-3 border-b bg-white">
        <h3 className="text-sm font-semibold text-gray-700">
          Unassigned ({jobs.length})
        </h3>
      </div>
      <ScrollArea className="flex-1 p-3">
        <div className="space-y-2">
          {jobs.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-8">
              No unassigned jobs
            </p>
          ) : (
            jobs.map((job) => <DraggableJobCard key={job.id} job={job} />)
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
