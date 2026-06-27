"use client";

import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from "date-fns";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface MonthViewProps {
  currentDate: Date;
  onDayClick: (date: Date) => void;
  onMonthChange: (date: Date) => void;
}

export function MonthView({
  currentDate,
  onDayClick,
  onMonthChange,
}: MonthViewProps) {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  // Build array of all days to display
  const days: Date[] = [];
  let day = calStart;
  while (day <= calEnd) {
    days.push(day);
    day = addDays(day, 1);
  }

  // Fetch board data for the month start (we'll just show counts)
  const { data: boardData, isLoading } = api.dispatch.getBoardData.useQuery({
    date: monthStart,
  });

  // Count jobs per day
  const jobCounts = new Map<string, number>();
  if (boardData?.scheduledJobs) {
    for (const job of boardData.scheduledJobs) {
      if (job.scheduledDate) {
        const key = format(new Date(job.scheduledDate), "yyyy-MM-dd");
        jobCounts.set(key, (jobCounts.get(key) ?? 0) + 1);
      }
    }
  }

  const today = new Date();

  return (
    <div className="flex-1 overflow-auto p-4">
      {/* Month Header */}
      <div className="flex items-center justify-between mb-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onMonthChange(subMonths(currentDate, 1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h2 className="text-lg font-semibold text-gray-900">
          {format(currentDate, "MMMM yyyy")}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onMonthChange(addMonths(currentDate, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <>
          {/* Day-of-week headers */}
          <div className="grid grid-cols-7 gap-1 mb-1">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div
                key={d}
                className="text-xs font-medium text-gray-500 text-center py-1"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const key = format(d, "yyyy-MM-dd");
              const count = jobCounts.get(key) ?? 0;
              const isCurrentMonth = isSameMonth(d, currentDate);
              const isCurrentDay = isSameDay(d, today);

              return (
                <button
                  key={key}
                  onClick={() => onDayClick(d)}
                  className={cn(
                    "h-16 rounded-lg border text-left px-2 py-1 hover:bg-blue-50 transition-colors",
                    isCurrentMonth ? "bg-white" : "bg-gray-50 text-gray-400",
                    isCurrentDay && "border-blue-400 ring-1 ring-blue-200"
                  )}
                >
                  <div
                    className={cn(
                      "text-sm font-medium",
                      isCurrentDay && "text-blue-600"
                    )}
                  >
                    {format(d, "d")}
                  </div>
                  {count > 0 && (
                    <div className="flex items-center gap-1 mt-1">
                      <div className="w-2 h-2 rounded-full bg-blue-500" />
                      <span className="text-xs text-gray-500">{count} jobs</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
