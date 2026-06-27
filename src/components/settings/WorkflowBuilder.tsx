"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { WORKFLOW_TRIGGER_LABELS, WORKFLOW_ACTION_LABELS } from "@/lib/constants";
import { Plus, Trash2 } from "lucide-react";

interface WorkflowStep {
  delayDays: number;
  action: "SEND_SMS" | "SEND_EMAIL" | "CREATE_TASK";
  templateId?: string;
  note?: string;
}

interface WorkflowBuilderProps {
  open: boolean;
  onClose: () => void;
  workflowId?: string;
}

export function WorkflowBuilder({ open, onClose, workflowId }: WorkflowBuilderProps) {
  const utils = api.useUtils();
  const isEdit = !!workflowId;

  const { data: existing } = api.workflow.getById.useQuery(
    { id: workflowId! },
    { enabled: open && isEdit }
  );
  const { data: templates } = api.communication.templateList.useQuery(undefined, {
    enabled: open,
  });

  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState<string>("JOB_COMPLETED");
  const [steps, setSteps] = useState<WorkflowStep[]>([
    { delayDays: 3, action: "SEND_SMS" },
  ]);

  useEffect(() => {
    if (existing && isEdit) {
      setName(existing.name);
      setTrigger(existing.trigger);
      const parsed = Array.isArray(existing.steps) ? existing.steps as unknown as WorkflowStep[] : [{ delayDays: 3, action: "SEND_SMS" as const }];
      setSteps(parsed);
    } else if (!isEdit) {
      setName("");
      setTrigger("JOB_COMPLETED");
      setSteps([{ delayDays: 3, action: "SEND_SMS" }]);
    }
  }, [existing, isEdit]);

  const createMutation = api.workflow.create.useMutation({
    onSuccess: () => {
      toast.success("Workflow created");
      utils.workflow.list.invalidate();
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = api.workflow.update.useMutation({
    onSuccess: () => {
      toast.success("Workflow updated");
      utils.workflow.list.invalidate();
      utils.workflow.getById.invalidate();
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  function addStep() {
    setSteps((prev) => [...prev, { delayDays: 7, action: "SEND_EMAIL" }]);
  }

  function removeStep(index: number) {
    setSteps((prev) => prev.filter((_, i) => i !== index));
  }

  function updateStep(index: number, field: keyof WorkflowStep, value: unknown) {
    setSteps((prev) =>
      prev.map((s, i) => (i === index ? { ...s, [field]: value } : s))
    );
  }

  function handleSave() {
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    if (steps.length === 0) {
      toast.error("At least one step is required");
      return;
    }

    const data = {
      name,
      trigger: trigger as "JOB_COMPLETED" | "ESTIMATE_SENT" | "INVOICE_OVERDUE" | "MAINTENANCE_DUE" | "REVIEW_REQUEST",
      steps,
    };

    if (isEdit && workflowId) {
      updateMutation.mutate({ id: workflowId, data });
    } else {
      createMutation.mutate({ ...data, isActive: true });
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Workflow" : "Create Workflow"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Workflow Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Post-job review request"
            />
          </div>

          <div className="space-y-2">
            <Label>Trigger</Label>
            <Select value={trigger} onValueChange={(val) => { if (val) setTrigger(val); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(WORKFLOW_TRIGGER_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Steps</Label>
              <Button variant="outline" size="sm" onClick={addStep}>
                <Plus className="mr-1 h-3 w-3" />
                Add Step
              </Button>
            </div>

            {steps.map((step, i) => (
              <div key={i} className="flex items-end gap-2 rounded-md border p-3 bg-gray-50">
                <div className="flex-1 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Delay (days)</Label>
                      <Input
                        type="number"
                        min={0}
                        value={step.delayDays}
                        onChange={(e) => updateStep(i, "delayDays", parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Action</Label>
                      <Select
                        value={step.action}
                        onValueChange={(val) => { if (val) updateStep(i, "action", val); }}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(WORKFLOW_ACTION_LABELS).map(([value, label]) => (
                            <SelectItem key={value} value={value}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {(step.action === "SEND_SMS" || step.action === "SEND_EMAIL") && templates && templates.length > 0 && (
                    <div className="space-y-1">
                      <Label className="text-xs">Template (optional)</Label>
                      <Select
                        value={step.templateId ?? ""}
                        onValueChange={(val) => { if (val) updateStep(i, "templateId", val === "none" ? undefined : val); }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select template..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No template</SelectItem>
                          {templates
                            .filter((t) => step.action === "SEND_SMS" ? t.type === "SMS" : t.type === "EMAIL")
                            .map((t) => (
                              <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {step.action === "CREATE_TASK" && (
                    <div className="space-y-1">
                      <Label className="text-xs">Note</Label>
                      <Input
                        value={step.note ?? ""}
                        onChange={(e) => updateStep(i, "note", e.target.value)}
                        placeholder="Follow up manually"
                      />
                    </div>
                  )}
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeStep(i)}
                  disabled={steps.length <= 1}
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSave} disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Save Changes" : "Create Workflow"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
