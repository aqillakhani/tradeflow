"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/trpc";

const visitSchema = z.object({
  scheduledDate: z.string().min(1, "Scheduled date is required"),
});

type VisitFormValues = z.infer<typeof visitSchema>;

interface AddVisitModalProps {
  open: boolean;
  onClose: () => void;
  agreementId: string;
  onVisitAdded: () => void;
}

export function AddVisitModal({
  open,
  onClose,
  agreementId,
  onVisitAdded,
}: AddVisitModalProps) {
  const form = useForm<VisitFormValues>({
    resolver: zodResolver(visitSchema),
    defaultValues: {
      scheduledDate: "",
    },
  });

  const addVisitMutation = api.agreement.addVisit.useMutation({
    onSuccess: () => {
      toast.success("Visit added");
      form.reset();
      onVisitAdded();
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleSubmit = form.handleSubmit((data) => {
    addVisitMutation.mutate({
      agreementId,
      scheduledDate: new Date(data.scheduledDate),
    });
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Visit</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="scheduledDate">Scheduled Date</Label>
            <Input
              id="scheduledDate"
              type="date"
              {...form.register("scheduledDate")}
            />
            {form.formState.errors.scheduledDate && (
              <p className="text-sm text-red-600">
                {form.formState.errors.scheduledDate.message}
              </p>
            )}
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={addVisitMutation.isPending}
              className="flex-1"
            >
              {addVisitMutation.isPending ? "Adding..." : "Add Visit"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
