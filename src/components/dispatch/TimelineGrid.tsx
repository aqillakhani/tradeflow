"use client";

import { useDroppable } from "@dnd-kit/core";
import { DISPATCH_HOURS, JOB_STATUS_BLOCK_COLORS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

interface Tech {
  id: string;
  name: string;
  color: string | null;
}

interface ScheduledJob {
  id: string;
  jobNumber: number;
  jobType: string;
  status: string;
  priority: string;
  estimatedDurationMin: number;
  scheduledStartTime: Date | string | null;
  scheduledEndTime: Date | string | null;
  assignedTechIds: string[];
  customer: { id: string; firstName: string; lastName: string };
}

interface TimelineGridProps {
  techs: Tech[];
  jobs: ScheduledJob[];
  onJobClick: (jobId: string) => void;
}

const HOUR_WIDTH = 120;
const ROW_HEIGHT = 64;
const HOURS = Array.from(
  { length: DISPATCH_HOURS.END - DISPATCH_HOURS.START },
  (_, i) => DISPATCH_HOURS.START + i
);

function getJobPosition(job: ScheduledJob) {
  if (!job.scheduledStartTime) return null;
  const start = new Date(job.scheduledStartTime);
  const end = job.scheduledEndTime
    ? new Date(job.scheduledEndTime)
    : new Date(start.getTime() + job.estimatedDurationMin * 60000);

  const startHour = start.getHours() + start.getMinutes() / 60;
  const endHour = end.getHours() + end.getMinutes() / 60;

  const left = (startHour - DISPATCH_HOURS.START) * HOUR_WIDTH;
  const width = (endHour - startHour) * HOUR_WIDTH;

  return { left: Math.max(0, left), width: Math.max(HOUR_WIDTH / 2, width) };
}

function DroppableCell({
  techId,
  hour,
}: {
  techId: string;
  hour: number;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `cell-${techId}-${hour}`,
    data: { techId, hour },
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "absolute top-0 bottom-0 border-r border-gray-100",
        isOver && "bg-blue-50"
      )}
      style={{
        left: (hour - DISPATCH_HOURS.START) * HOUR_WIDTH,
        width: HOUR_WIDTH,
      }}
    />
  );
}

function JobBlock({
  job,
  onClick,
}: {
  job: ScheduledJob;
  onClick: () => void;
}) {
  const pos = getJobPosition(job);
  if (!pos) return null;

  const colorClass = JOB_STATUS_BLOCK_COLORS[job.status] ?? "bg-gray-400";
  const startTime = job.scheduledStartTime
    ? format(new Date(job.scheduledStartTime), "h:mm a")
    : "";

  return (
    <button
      onClick={onClick}
      className={cn(
        "absolute top-1 bottom-1 rounded-md px-2 py-1 text-white text-xs font-medium truncate shadow-sm hover:shadow-md transition-shadow cursor-pointer z-10",
        colorClass,
        job.priority === "EMERGENCY" && "ring-2 ring-red-400 ring-offset-1"
      )}
      style={{ left: pos.left, width: pos.width }}
      title={`#${job.jobNumber} - ${job.customer.lastName} - ${startTime}`}
    >
      <div className="truncate">
        {job.customer.lastName}
      </div>
      <div className="truncate text-white/80">
        {startTime}
      </div>
    </button>
  );
}

export function TimelineGrid({ techs, jobs, onJobClick }: TimelineGridProps) {
  const totalWidth = HOURS.length * HOUR_WIDTH;

  return (
    <div className="flex-1 overflow-auto">
      <div style={{ minWidth: totalWidth + 140 }}>
        {/* Header row */}
        <div className="flex border-b bg-gray-50 sticky top-0 z-20">
          <div className="w-[140px] shrink-0 px-3 py-2 border-r bg-gray-50 text-xs font-medium text-gray-500">
            Technician
          </div>
          <div className="flex relative">
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="text-xs text-gray-400 font-medium border-r border-gray-100 px-2 py-2"
                style={{ width: HOUR_WIDTH }}
              >
                {format(new Date(2000, 0, 1, hour), "h a")}
              </div>
            ))}
          </div>
        </div>

        {/* Tech rows */}
        {techs.map((tech) => {
          const techJobs = jobs.filter((j) =>
            j.assignedTechIds.includes(tech.id)
          );

          return (
            <div key={tech.id} className="flex border-b hover:bg-gray-50/50">
              <div className="w-[140px] shrink-0 px-3 flex items-center gap-2 border-r bg-white">
                <div
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: tech.color ?? "#6b7280" }}
                />
                <span className="text-sm font-medium text-gray-700 truncate">
                  {tech.name}
                </span>
              </div>
              <div className="relative" style={{ width: totalWidth, height: ROW_HEIGHT }}>
                {/* Droppable cells for each hour */}
                {HOURS.map((hour) => (
                  <DroppableCell
                    key={`${tech.id}-${hour}`}
                    techId={tech.id}
                    hour={hour}
                  />
                ))}
                {/* Job blocks */}
                {techJobs.map((job) => (
                  <JobBlock
                    key={job.id}
                    job={job}
                    onClick={() => onJobClick(job.id)}
                  />
                ))}
              </div>
            </div>
          );
        })}

        {techs.length === 0 && (
          <div className="flex items-center justify-center py-16 text-gray-400 text-sm">
            No technicians found. Add team members in Settings.
          </div>
        )}
      </div>
    </div>
  );
}
