"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format, differenceInMinutes } from "date-fns";
import { Clock, LogOut, LogIn } from "lucide-react";

interface JobTimeEntriesProps {
  jobId: string;
  timeEntries: Array<{
    id: string;
    clockIn: Date | string;
    clockOut: Date | string | null;
    durationMin: number | null;
    entryType: "TRAVEL" | "ON_SITE" | "BREAK";
    user: { id: string; name: string };
  }>;
  currentUserId: string;
}

const ENTRY_TYPE_BADGE_COLORS: Record<string, string> = {
  TRAVEL: "bg-blue-100 text-blue-700",
  ON_SITE: "bg-green-100 text-green-700",
  BREAK: "bg-yellow-100 text-yellow-700",
};

const ENTRY_TYPE_LABELS: Record<string, string> = {
  TRAVEL: "Travel",
  ON_SITE: "On Site",
  BREAK: "Break",
};

export function JobTimeEntries({
  jobId,
  timeEntries,
  currentUserId,
}: JobTimeEntriesProps) {
  const [clockingInProgress, setClockingInProgress] = useState(false);

  const clockInMutation = api.job.clockIn.useMutation({
    onSuccess: () => {
      toast.success("Clocked in");
      setClockingInProgress(false);
    },
    onError: (err) => toast.error(err.message),
  });

  const clockOutMutation = api.job.clockOut.useMutation({
    onSuccess: () => {
      toast.success("Clocked out");
    },
    onError: (err) => toast.error(err.message),
  });

  const handleClockIn = () => {
    setClockingInProgress(true);
    clockInMutation.mutate({
      jobId,
      entryType: "ON_SITE",
    });
  };

  const handleClockOut = (entryId: string) => {
    clockOutMutation.mutate({
      id: entryId,
    });
  };

  // Find active entry (no clockOut)
  const activeEntry = timeEntries.find((entry) => !entry.clockOut);

  const formatDuration = (durationMin: number | null) => {
    if (!durationMin) return "—";
    const hours = Math.floor(durationMin / 60);
    const minutes = durationMin % 60;
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Time Entries</CardTitle>
        {!activeEntry && (
          <Button
            size="sm"
            onClick={handleClockIn}
            disabled={clockInMutation.isPending}
          >
            <LogIn className="mr-2 h-4 w-4" />
            {clockInMutation.isPending ? "Clocking in..." : "Clock In"}
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Clock In</TableHead>
                <TableHead>Clock Out</TableHead>
                <TableHead className="text-right">Duration</TableHead>
                <TableHead className="w-20">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {timeEntries.map((entry) => {
                // Calculate duration if clockOut exists
                let duration = entry.durationMin;
                if (!duration && entry.clockOut) {
                  const clockInDate = entry.clockIn instanceof Date ? entry.clockIn : new Date(entry.clockIn);
                  const clockOutDate = entry.clockOut instanceof Date ? entry.clockOut : new Date(entry.clockOut);
                  duration = differenceInMinutes(
                    clockOutDate,
                    clockInDate
                  );
                }

                return (
                  <TableRow
                    key={entry.id}
                    className={!entry.clockOut ? "bg-blue-50" : ""}
                  >
                    <TableCell className="font-medium">
                      {entry.user.name}
                    </TableCell>
                    <TableCell>
                      <Badge className={ENTRY_TYPE_BADGE_COLORS[entry.entryType]}>
                        {ENTRY_TYPE_LABELS[entry.entryType]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {format(entry.clockIn instanceof Date ? entry.clockIn : new Date(entry.clockIn), "h:mm a")}
                    </TableCell>
                    <TableCell>
                      {entry.clockOut
                        ? format(entry.clockOut instanceof Date ? entry.clockOut : new Date(entry.clockOut), "h:mm a")
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatDuration(duration)}
                    </TableCell>
                    <TableCell>
                      {!entry.clockOut && currentUserId === entry.user.id ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleClockOut(entry.id)}
                          disabled={clockOutMutation.isPending}
                        >
                          <LogOut className="mr-1 h-3 w-3" />
                          Clock Out
                        </Button>
                      ) : !entry.clockOut ? (
                        <span className="text-xs text-gray-500">Active</span>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
              {timeEntries.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-gray-500">
                    No time entries yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
