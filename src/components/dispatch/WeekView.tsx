"use client";

import { format, startOfWeek, addDays, isSameDay } from "date-fns";
import { api } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { JOB_STATUS_BLOCK_COLORS, JOB_TYPE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface WeekViewProps {
  currentDate: Date;
  onDayClick: (date: Date) => void;
}

export function WeekView({ currentDate, onDayClick }: WeekViewProps) {
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  // Fetch jobs for the whole week
  const { data: boardData, isLoading } = api.dispatch.getBoardData.useQuery({
    date: weekStart,
  });

  // Group jobs by day
  type ScheduledJob = NonNullable<typeof boardData>["scheduledJobs"][number];
  const jobsByDay = new Map<string, ScheduledJob[]>();
  if (boardData?.scheduledJobs) {
    for (const job of boardData.scheduledJobs) {
      if (job.scheduledDate) {
        const key = format(new Date(job.scheduledDate), "yyyy-MM-dd");
        if (!jobsByDay.has(key)) jobsByDay.set(key, []);
        jobsByDay.get(key)!.push(job);
      }
    }
  }

  if (isLoading) {
    return (
      <div className="flex-1 p-6">
        <Skeleton className="h-full w-full" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto p-4">
      <div className="grid grid-cols-7 gap-3">
        {days.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          const dayJobs = jobsByDay.get(key) ?? [];
          const isToday = isSameDay(day, new Date());

          return (
            <div
              key={key}
              className={cn(
                "border rounded-lg bg-white min-h-[200px] cursor-pointer hover:border-blue-300 transition-colors",
                isToday && "border-blue-400 ring-1 ring-blue-200"
              )}
              onClick={() => onDayClick(day)}
            >
              <div
                className={cn(
                  "px-3 py-2 border-b text-sm font-medium",
                  isToday ? "bg-blue-50 text-blue-700" : "text-gray-600"
                )}
              >
                <div>{format(day, "EEE")}</div>
                <div className="text-lg">{format(day, "d")}</div>
              </div>
              <div className="p-2 space-y-1">
                {dayJobs.slice(0, 5).map((job) => (
                  <div
                    key={job.id}
                    className={cn(
                      "rounded px-2 py-1 text-xs text-white truncate",
                      JOB_STATUS_BLOCK_COLORS[job.status]
                    )}
                  >
                    {job.scheduledStartTime &&
                      format(new Date(job.scheduledStartTime), "h:mm a")}{" "}
                    {job.customer.lastName}
                  </div>
                ))}
                {dayJobs.length > 5 && (
                  <p className="text-xs text-gray-400 px-2">
                    +{dayJobs.length - 5} more
                  </p>
                )}
                {dayJobs.length === 0 && (
                  <p className="text-xs text-gray-300 px-2 py-4 text-center">
                    No jobs
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
