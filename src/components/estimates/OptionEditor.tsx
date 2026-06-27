"use client";

import { useState, useMemo } from "react";
import { toast } from "sonner";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ESTIMATE_TIER_LABELS } from "@/lib/constants";
import { Plus, X, ChevronDown, ChevronUp } from "lucide-react";
import { format } from "date-fns";

interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  unitCost?: number | null;
  taxRate?: number | null;
}

interface EstimateOption {
  id: string;
  tier: string;
  name: string;
  description?: string | null;
  lineItems: LineItem[];
  subtotal: number;
  tax: number;
  total: number;
}

interface OptionEditorProps {
  option: EstimateOption;
  estimateId: string;
  canEdit: boolean;
}

export function OptionEditor({
  option,
  estimateId,
  canEdit,
}: OptionEditorProps) {
  const [nameValue, setNameValue] = useState(option.name);
  const [descriptionValue, setDescriptionValue] = useState(
    option.description || ""
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [addFormData, setAddFormData] = useState({
    description: "",
    quantity: 1,
    unitPrice: "",
    priceBookItemId: "",
    unitCost: "",
    taxRate: "",
  });

  const utils = api.useUtils();

  // Queries
  const { data: pricebookItems, isLoading: pricebookLoading } =
    api.pricebook.list.useQuery(
      { activeOnly: true, limit: 100 },
      { enabled: showAddForm }
    );

  // Mutations
  const updateOptionMutation = api.estimate.updateOption.useMutation({
    onSuccess: () => {
      utils.estimate.getById.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const addLineItemMutation = api.estimate.addLineItem.useMutation({
    onSuccess: () => {
      setAddFormData({
        description: "",
        quantity: 1,
        unitPrice: "",
        priceBookItemId: "",
        unitCost: "",
        taxRate: "",
      });
      setShowAddForm(false);
      recalculateMutation.mutate({ id: estimateId });
    },
    onError: (err) => toast.error(err.message),
  });

  const removeLineItemMutation = api.estimate.removeLineItem.useMutation({
    onSuccess: () => {
      recalculateMutation.mutate({ id: estimateId });
    },
    onError: (err) => toast.error(err.message),
  });

  const recalculateMutation = api.estimate.recalculate.useMutation({
    onSuccess: () => {
      utils.estimate.getById.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  function handleNameBlur() {
    if (nameValue !== option.name) {
      updateOptionMutation.mutate({
        optionId: option.id,
        name: nameValue,
      });
    }
  }

  function handleDescriptionBlur() {
    if (descriptionValue !== (option.description || "")) {
      updateOptionMutation.mutate({
        optionId: option.id,
        description: descriptionValue || undefined,
      });
    }
  }

  function handleAddLineItem() {
    if (!addFormData.description || !addFormData.unitPrice) {
      toast.error("Description and price are required");
      return;
    }

    addLineItemMutation.mutate({
      optionId: option.id,
      description: addFormData.description,
      quantity: addFormData.quantity,
      unitPrice: parseFloat(addFormData.unitPrice),
      priceBookItemId: addFormData.priceBookItemId || undefined,
      unitCost: addFormData.unitCost ? parseFloat(addFormData.unitCost) : undefined,
      taxRate: addFormData.taxRate ? parseFloat(addFormData.taxRate) : undefined,
    });
  }

  function handleSelectPricebook(itemId: string | null) {
    if (!itemId) return;
    const item = pricebookItems?.items.find((i) => i.id === itemId);
    if (item) {
      setAddFormData((prev) => ({
        ...prev,
        priceBookItemId: itemId,
        description: item.name,
        unitPrice: (item.unitPrice || 0).toString(),
      }));
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Input
                value={nameValue}
                onChange={(e) => setNameValue(e.target.value)}
                onBlur={handleNameBlur}
                className="font-bold text-lg"
                disabled={!canEdit}
              />
            </div>
            <p className="text-xs text-gray-500">
              {ESTIMATE_TIER_LABELS[option.tier] || option.tier}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Description */}
        {canEdit && (
          <Textarea
            value={descriptionValue}
            onChange={(e) => setDescriptionValue(e.target.value)}
            onBlur={handleDescriptionBlur}
            placeholder="Option description (optional)"
            rows={2}
            className="text-sm"
          />
        )}

        <Separator />

        {/* Line Items Table */}
        <div className="overflow-x-auto">
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead className="w-20 text-right">Qty</TableHead>
                <TableHead className="w-24 text-right">Price</TableHead>
                <TableHead className="w-24 text-right">Total</TableHead>
                {canEdit && <TableHead className="w-8"></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {option.lineItems.map((item) => {
                const itemTotal = item.quantity * item.unitPrice;
                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.description}
                    </TableCell>
                    <TableCell className="text-right">
                      {item.quantity}
                    </TableCell>
                    <TableCell className="text-right">
                      ${item.unitPrice.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      ${itemTotal.toFixed(2)}
                    </TableCell>
                    {canEdit && (
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() =>
                            removeLineItemMutation.mutate({ id: item.id })
                          }
                          disabled={removeLineItemMutation.isPending}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* Add Item Form */}
        {canEdit && (
          <>
            {showAddForm ? (
              <div className="space-y-3 border rounded-lg p-4 bg-gray-50">
                <div className="space-y-2">
                  <Label htmlFor={`pb-${option.id}`}>From Price Book (optional)</Label>
                  <Select
                    value={addFormData.priceBookItemId}
                    onValueChange={handleSelectPricebook}
                  >
                    <SelectTrigger id={`pb-${option.id}`}>
                      <SelectValue placeholder="Search price book..." />
                    </SelectTrigger>
                    <SelectContent>
                      {pricebookLoading ? (
                        <div className="p-2 text-sm text-gray-500">Loading...</div>
                      ) : (
                        pricebookItems?.items.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.name} — ${item.unitPrice.toFixed(2)}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor={`desc-${option.id}`}>Description *</Label>
                    <Input
                      id={`desc-${option.id}`}
                      value={addFormData.description}
                      onChange={(e) =>
                        setAddFormData((p) => ({
                          ...p,
                          description: e.target.value,
                        }))
                      }
                      placeholder="Item description"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`qty-${option.id}`}>Quantity</Label>
                    <Input
                      id={`qty-${option.id}`}
                      type="number"
                      min="1"
                      value={addFormData.quantity}
                      onChange={(e) =>
                        setAddFormData((p) => ({
                          ...p,
                          quantity: parseInt(e.target.value) || 1,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`price-${option.id}`}>Unit Price *</Label>
                    <Input
                      id={`price-${option.id}`}
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={addFormData.unitPrice}
                      onChange={(e) =>
                        setAddFormData((p) => ({
                          ...p,
                          unitPrice: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`cost-${option.id}`}>Unit Cost (optional)</Label>
                    <Input
                      id={`cost-${option.id}`}
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={addFormData.unitCost}
                      onChange={(e) =>
                        setAddFormData((p) => ({
                          ...p,
                          unitCost: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor={`tax-${option.id}`}>Tax Rate % (optional)</Label>
                    <Input
                      id={`tax-${option.id}`}
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={addFormData.taxRate}
                      onChange={(e) =>
                        setAddFormData((p) => ({
                          ...p,
                          taxRate: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="flex gap-2 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAddForm(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAddLineItem}
                    disabled={addLineItemMutation.isPending}
                  >
                    {addLineItemMutation.isPending ? "Adding..." : "Add Item"}
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setShowAddForm(true)}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Line Item
              </Button>
            )}
          </>
        )}

        <Separator />

        {/* Totals */}
        <div className="space-y-2 text-sm font-medium">
          <div className="flex justify-between">
            <span className="text-gray-600">Subtotal</span>
            <span>${option.subtotal.toFixed(2)}</span>
          </div>
          {option.tax > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-600">Tax</span>
              <span>${option.tax.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-lg border-t pt-2">
            <span>Total</span>
            <span>${option.total.toFixed(2)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
