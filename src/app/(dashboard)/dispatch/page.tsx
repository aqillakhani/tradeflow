"use client";

import { useState, useCallback } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { format, addDays, subDays, startOfDay } from "date-fns";
import { toast } from "sonner";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { DISPATCH_HOURS, JOB_PRIORITY_COLORS, JOB_PRIORITY_LABELS, JOB_TYPE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { UnassignedQueue } from "@/components/dispatch/UnassignedQueue";
import { TimelineGrid } from "@/components/dispatch/TimelineGrid";
import { JobDetailPanel } from "@/components/dispatch/JobDetailPanel";
import { WeekView } from "@/components/dispatch/WeekView";
import { MonthView } from "@/components/dispatch/MonthView";

export default function DispatchPage() {
  const [currentDate, setCurrentDate] = useState(() => startOfDay(new Date()));
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("day");
  const [draggedJob, setDraggedJob] = useState<{ id: string; customerName: string; jobType: string; priority: string } | null>(null);

  const utils = api.useUtils();

  const { data: boardData, isLoading } = api.dispatch.getBoardData.useQuery(
    { date: currentDate },
    { refetchInterval: 15000 }
  );

  const assignMutation = api.dispatch.assignJob.useMutation({
    onSuccess: () => {
      toast.success("Job assigned");
      utils.dispatch.getBoardData.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const reschedMutation = api.dispatch.rescheduleJob.useMutation({
    onSuccess: () => {
      toast.success("Job rescheduled");
      utils.dispatch.getBoardData.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const reassignMutation = api.dispatch.reassignJob.useMutation({
    onSuccess: () => {
      toast.success("Job reassigned");
      utils.dispatch.getBoardData.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const data = event.active.data.current;
    if (data?.job) {
      setDraggedJob({
        id: data.job.id,
        customerName: `${data.job.customer.lastName}`,
        jobType: data.job.jobType,
        priority: data.job.priority,
      });
    }
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setDraggedJob(null);
      const { active, over } = event;
      if (!over) return;

      const overId = String(over.id);
      if (!overId.startsWith("cell-")) return;

      // Parse drop target: cell-{techId}-{hour}
      const parts = overId.split("-");
      const techId = parts.slice(1, -1).join("-");
      const hour = parseInt(parts[parts.length - 1], 10);

      const activeData = active.data.current;
      if (!activeData?.job) return;

      const job = activeData.job;
      const isFromQueue = activeData.source === "queue";

      const startTime = new Date(currentDate);
      startTime.setHours(hour, 0, 0, 0);
      const endTime = new Date(startTime.getTime() + job.estimatedDurationMin * 60000);

      if (isFromQueue) {
        // Assign from unassigned queue
        assignMutation.mutate({
          jobId: job.id,
          techId,
          scheduledDate: currentDate,
          scheduledStartTime: startTime,
          scheduledEndTime: endTime,
        });
      } else if (job.assignedTechIds?.[0] !== techId) {
        // Reassign to different tech
        reassignMutation.mutate({ jobId: job.id, toTechId: techId });
      } else {
        // Reschedule same tech, different time
        reschedMutation.mutate({
          jobId: job.id,
          scheduledDate: currentDate,
          scheduledStartTime: startTime,
          scheduledEndTime: endTime,
        });
      }
    },
    [currentDate, assignMutation, reschedMutation, reassignMutation]
  );

  const isToday = format(currentDate, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-white shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-gray-900">Dispatch</h1>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCurrentDate((d) => subDays(d, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant={isToday ? "default" : "outline"}
              size="sm"
              onClick={() => setCurrentDate(startOfDay(new Date()))}
            >
              Today
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCurrentDate((d) => addDays(d, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex items-center gap-1.5 text-sm text-gray-600">
            <CalendarDays className="h-4 w-4" />
            {format(currentDate, "EEEE, MMMM d, yyyy")}
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="day">Day</TabsTrigger>
            <TabsTrigger value="week">Week</TabsTrigger>
            <TabsTrigger value="month">Month</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Content */}
      {activeTab === "day" && (
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex flex-1 overflow-hidden">
            {isLoading ? (
              <div className="flex-1 p-6">
                <Skeleton className="h-full w-full" />
              </div>
            ) : (
              <>
                <UnassignedQueue jobs={boardData?.unassignedJobs ?? []} />
                <TimelineGrid
                  techs={boardData?.techs ?? []}
                  jobs={boardData?.scheduledJobs ?? []}
                  onJobClick={setSelectedJobId}
                />
              </>
            )}
          </div>

          {/* Drag overlay */}
          <DragOverlay>
            {draggedJob && (
              <div className="rounded-md border bg-white p-3 shadow-lg w-56 opacity-90">
                <p className="text-sm font-medium">{draggedJob.customerName}</p>
                <p className="text-xs text-gray-500">
                  {JOB_TYPE_LABELS[draggedJob.jobType]}
                </p>
                <Badge className={cn("text-xs mt-1", JOB_PRIORITY_COLORS[draggedJob.priority])}>
                  {JOB_PRIORITY_LABELS[draggedJob.priority]}
                </Badge>
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}

      {activeTab === "week" && (
        <WeekView
          currentDate={currentDate}
          onDayClick={(date) => {
            setCurrentDate(date);
            setActiveTab("day");
          }}
        />
      )}

      {activeTab === "month" && (
        <MonthView
          currentDate={currentDate}
          onDayClick={(date) => {
            setCurrentDate(date);
            setActiveTab("day");
          }}
          onMonthChange={setCurrentDate}
        />
      )}

      {/* Job detail slide-out */}
      <JobDetailPanel
        jobId={selectedJobId}
        open={!!selectedJobId}
        onClose={() => setSelectedJobId(null)}
      />
    </div>
  );
}
