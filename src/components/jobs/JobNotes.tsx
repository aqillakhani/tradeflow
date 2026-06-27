"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox as CheckboxComponent } from "@/components/ui/checkbox";
import { formatDistanceToNow } from "date-fns";
import { Send } from "lucide-react";

interface JobNotesProps {
  jobId: string;
  notes: Array<{
    id: string;
    content: string;
    isInternal: boolean;
    user: { name: string };
    createdAt: Date | string;
  }>;
}

export function JobNotes({ jobId, notes }: JobNotesProps) {
  const [content, setContent] = useState("");
  const [isInternal, setIsInternal] = useState(true);

  const addNoteMutation = api.job.addNote.useMutation({
    onSuccess: () => {
      toast.success("Note added");
      setContent("");
      setIsInternal(true);
    },
    onError: (err) => toast.error(err.message),
  });

  const handleAddNote = () => {
    if (!content.trim()) {
      toast.error("Note cannot be empty");
      return;
    }

    addNoteMutation.mutate({
      jobId,
      content: content.trim(),
      isInternal,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notes</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add Note Form */}
        <div className="space-y-3 p-4 bg-gray-50 rounded-md border">
          <div>
            <Label htmlFor="note">Add a Note</Label>
            <Textarea
              id="note"
              placeholder="Type your note here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="mt-1 min-h-24"
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckboxComponent
                id="internal"
                checked={isInternal}
                onChange={(e) => setIsInternal(e.target.checked)}
              />
              <Label htmlFor="internal" className="cursor-pointer">
                Internal note (not visible to customer)
              </Label>
            </div>

            <Button
              onClick={handleAddNote}
              disabled={addNoteMutation.isPending || !content.trim()}
              size="sm"
            >
              <Send className="mr-2 h-4 w-4" />
              {addNoteMutation.isPending ? "Posting..." : "Post"}
            </Button>
          </div>
        </div>

        {/* Notes List */}
        <div className="space-y-3">
          {notes.length === 0 ? (
            <p className="text-center text-gray-500 py-6">No notes yet</p>
          ) : (
            notes.map((note) => (
              <div
                key={note.id}
                className={`p-3 rounded-md border-l-4 ${
                  note.isInternal
                    ? "bg-gray-50 border-gray-300"
                    : "bg-blue-50 border-blue-300"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-medium text-sm">{note.user.name}</p>
                    <p className="text-xs text-gray-500">
                      {formatDistanceToNow(note.createdAt instanceof Date ? note.createdAt : new Date(note.createdAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                  {note.isInternal && (
                    <span className="text-xs font-semibold text-gray-600 bg-gray-200 px-2 py-1 rounded">
                      Internal
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">
                  {note.content}
                </p>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
