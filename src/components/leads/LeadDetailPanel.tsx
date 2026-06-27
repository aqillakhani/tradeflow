"use client";

import { useState } from "react";
import Link from "next/link";
import { format, formatDistanceToNow } from "date-fns";
import { api } from "@/lib/trpc";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  LEAD_STATUS_LABELS,
  LEAD_STATUS_COLORS,
  CUSTOMER_SOURCE_LABELS,
} from "@/lib/constants";
import { ExternalLink, Send } from "lucide-react";

interface LeadDetailPanelProps {
  leadId: string | null;
  open: boolean;
  onClose: () => void;
}

export function LeadDetailPanel({
  leadId,
  open,
  onClose,
}: LeadDetailPanelProps) {
  const utils = api.useUtils();
  const [noteContent, setNoteContent] = useState("");

  const { data: lead, isLoading } = api.lead.getById.useQuery(
    { id: leadId! },
    { enabled: open && !!leadId }
  );

  const addNoteMutation = api.lead.addNote.useMutation({
    onSuccess: () => {
      toast.success("Note added");
      setNoteContent("");
      utils.lead.getById.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const convertToJobMutation = api.lead.convertToJob.useMutation({
    onSuccess: () => {
      toast.success("Lead converted to job");
      utils.lead.list.invalidate();
      utils.lead.getById.invalidate();
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleAddNote = () => {
    if (!noteContent.trim() || !lead) return;
    addNoteMutation.mutate({
      leadId: lead.id,
      content: noteContent,
    });
  };

  const canConvert = lead && lead.status === "WON";

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-96 sm:w-[420px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {isLoading ? (
              <Skeleton className="h-6 w-32" />
            ) : lead ? (
              `${lead.firstName} ${lead.lastName}`
            ) : (
              "Lead Details"
            )}
          </SheetTitle>
        </SheetHeader>

        {isLoading ? (
          <div className="space-y-4 mt-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : lead ? (
          <div className="space-y-4 mt-4">
            {/* Status + Source */}
            <div className="flex items-center gap-2">
              <Badge className={LEAD_STATUS_COLORS[lead.status]}>
                {LEAD_STATUS_LABELS[lead.status]}
              </Badge>
              <Badge variant="outline">
                {CUSTOMER_SOURCE_LABELS[lead.source] || lead.source}
              </Badge>
            </div>

            {/* Estimated Value */}
            {lead.estimatedValue && (
              <div className="p-3 rounded-lg bg-green-50 border border-green-200">
                <p className="text-xs text-green-600">Estimated Value</p>
                <p className="text-2xl font-bold text-green-700">
                  ${(lead.estimatedValue / 100).toLocaleString()}
                </p>
              </div>
            )}

            {/* Customer Info */}
            {lead.customer && (
              <>
                <Separator />
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-2">
                    LINKED CUSTOMER
                  </p>
                  <p className="text-sm font-medium text-gray-900">
                    {lead.customer.firstName} {lead.customer.lastName}
                  </p>
                </div>
              </>
            )}

            <Separator />

            {/* Contact Info */}
            <div className="space-y-2 text-sm">
              {lead.email && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Email</span>
                  <a
                    href={`mailto:${lead.email}`}
                    className="text-blue-600 hover:underline"
                  >
                    {lead.email}
                  </a>
                </div>
              )}
              {lead.phone && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Phone</span>
                  <a
                    href={`tel:${lead.phone}`}
                    className="text-blue-600 hover:underline"
                  >
                    {lead.phone}
                  </a>
                </div>
              )}
              {lead.assignedTo && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Assigned To</span>
                  <span className="font-medium">{lead.assignedTo.name}</span>
                </div>
              )}
              {lead.followUpDate && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Follow-up Date</span>
                  <span>{format(new Date(lead.followUpDate), "MMM d, yyyy")}</span>
                </div>
              )}
            </div>

            <Separator />

            {/* Notes Section */}
            <div>
              <p className="text-xs font-medium text-gray-500 mb-3">NOTES</p>

              {lead.notes && lead.notes.length > 0 ? (
                <div className="space-y-3 mb-4 max-h-48 overflow-y-auto">
                  {lead.notes.map((note) => (
                    <div
                      key={note.id || `${note.createdAt}`}
                      className="p-2 rounded bg-gray-50 border text-xs"
                    >
                      <div className="flex justify-between items-start gap-2 mb-1">
                        <p className="font-medium text-gray-700">
                          {note.user?.name || "Unknown"}
                        </p>
                        <p className="text-gray-500 whitespace-nowrap">
                          {formatDistanceToNow(new Date(note.createdAt), {
                            addSuffix: true,
                          })}
                        </p>
                      </div>
                      <p className="text-gray-600">{note.content}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-400 mb-4">No notes yet</p>
              )}

              {/* Add Note Form */}
              <div className="space-y-2 border-t pt-3">
                <Textarea
                  placeholder="Add a note..."
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  rows={2}
                  className="text-sm"
                />
                <Button
                  size="sm"
                  onClick={handleAddNote}
                  disabled={
                    !noteContent.trim() || addNoteMutation.isPending
                  }
                  className="w-full gap-2"
                >
                  <Send className="h-3 w-3" />
                  {addNoteMutation.isPending ? "Adding..." : "Add Note"}
                </Button>
              </div>
            </div>

            <Separator />

            {/* Actions */}
            <div className="space-y-2">
              {canConvert && (
                <Button
                  variant="default"
                  onClick={() =>
                    convertToJobMutation.mutate({ id: lead.id })
                  }
                  disabled={convertToJobMutation.isPending}
                  className="w-full"
                >
                  {convertToJobMutation.isPending
                    ? "Converting..."
                    : "Convert to Job"}
                </Button>
              )}

              <Link href={`/leads/${lead.id}`}>
                <Button variant="outline" className="w-full">
                  <ExternalLink className="mr-2 h-4 w-4" />
                  View Full Details
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <p className="text-gray-500 mt-4">Lead not found.</p>
        )}
      </SheetContent>
    </Sheet>
  );
}

// Note: Assume notes have: id?, content, createdAt, user?: { name }
interface Note {
  id?: string;
  content: string;
  createdAt: Date | string;
  user?: { name: string };
}
