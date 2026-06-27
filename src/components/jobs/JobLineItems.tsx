"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Trash2, Plus, Search } from "lucide-react";

interface JobLineItemsProps {
  jobId: string;
  lineItems: Array<{
    id: string;
    description: string;
    quantity: number;
    unitPrice: number;
    unitCost: number;
    taxRate: number;
    priceBookItem?: { id: string; name: string; description?: string } | null;
  }>;
  canEdit: boolean;
}

export function JobLineItems({
  jobId,
  lineItems,
  canEdit,
}: JobLineItemsProps) {
  const [addOpen, setAddOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPriceBookItem, setSelectedPriceBookItem] = useState<string>("");

  const { data: priceBookData } = api.pricebook.list.useQuery({
    activeOnly: true,
    limit: 100,
  });

  const priceBook = priceBookData?.items ?? [];

  const addLineItemMutation = api.job.addLineItem.useMutation({
    onSuccess: () => {
      toast.success("Line item added");
      setDescription("");
      setQuantity("1");
      setUnitPrice("");
      setSelectedPriceBookItem("");
      setSearchTerm("");
      setAddOpen(false);
    },
    onError: (err) => toast.error(err.message),
  });

  const removeLineItemMutation = api.job.removeLineItem.useMutation({
    onSuccess: () => {
      toast.success("Line item removed");
    },
    onError: (err) => toast.error(err.message),
  });

  const handleAddLineItem = () => {
    if (!description && !selectedPriceBookItem) {
      toast.error("Please enter a description or select a price book item");
      return;
    }

    if (!unitPrice) {
      toast.error("Please enter a unit price");
      return;
    }

    const item = selectedPriceBookItem
      ? priceBook?.find((p) => p.id === selectedPriceBookItem)
      : null;

    addLineItemMutation.mutate({
      jobId,
      description: description || item?.name || "Item",
      quantity: parseFloat(quantity) || 1,
      unitPrice: parseFloat(unitPrice),
      unitCost: item?.unitCost ?? 0,
      taxRate: item?.taxRate ?? 0,
      priceBookItemId: selectedPriceBookItem || undefined,
    });
  };

  const handleSelectPriceBookItem = (itemId: string) => {
    const item = priceBook?.find((p) => p.id === itemId);
    if (item) {
      setSelectedPriceBookItem(itemId);
      setDescription(item.name);
      setUnitPrice(item.unitPrice.toString());
      setSearchTerm("");
    }
  };

  const filteredPriceBook = priceBook.filter(
    (item) =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const subtotal = lineItems.reduce((sum, item) => {
    return sum + item.quantity * item.unitPrice;
  }, 0);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Line Items</CardTitle>
        {canEdit && (
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Item
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead className="w-20 text-right">Qty</TableHead>
                <TableHead className="w-24 text-right">Unit Price</TableHead>
                <TableHead className="w-24 text-right">Total</TableHead>
                {canEdit && <TableHead className="w-12">Action</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {lineItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">
                    {item.description}
                    {item.priceBookItem && (
                      <p className="text-xs text-gray-500 mt-1">
                        From: {item.priceBookItem.name}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right">
                    ${item.unitPrice.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    ${(item.quantity * item.unitPrice).toFixed(2)}
                  </TableCell>
                  {canEdit && (
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          removeLineItemMutation.mutate({ id: item.id })
                        }
                        disabled={removeLineItemMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
              {lineItems.length === 0 && (
                <TableRow>
                  <TableCell colSpan={canEdit ? 5 : 4} className="text-center py-6 text-gray-500">
                    No line items yet
                  </TableCell>
                </TableRow>
              )}
              {lineItems.length > 0 && (
                <TableRow className="bg-gray-50 font-semibold">
                  <TableCell colSpan={canEdit ? 3 : 2} className="text-right">
                    Subtotal
                  </TableCell>
                  <TableCell className="text-right">
                    ${subtotal.toFixed(2)}
                  </TableCell>
                  {canEdit && <TableCell></TableCell>}
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      {/* Add Line Item Modal */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Line Item</DialogTitle>
            <DialogDescription>
              Add a new line item to this job. You can search the price book or
              enter custom details.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Price Book Search */}
            <div>
              <Label>Price Book Item (Optional)</Label>
              <div className="relative mt-2">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search price book..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              {searchTerm && filteredPriceBook.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-48 overflow-y-auto">
                  {filteredPriceBook.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleSelectPriceBookItem(item.id)}
                      className="w-full text-left px-4 py-2 hover:bg-gray-100 border-b last:border-b-0"
                    >
                      <p className="font-medium text-sm">{item.name}</p>
                      {item.description && (
                        <p className="text-xs text-gray-500">
                          {item.description}
                        </p>
                      )}
                      <p className="text-xs text-gray-600">
                        ${item.unitPrice.toFixed(2)}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                placeholder="Item description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1"
              />
            </div>

            {/* Quantity */}
            <div>
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                placeholder="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1"
                step="0.01"
                min="0"
              />
            </div>

            {/* Unit Price */}
            <div>
              <Label htmlFor="unitPrice">Unit Price</Label>
              <Input
                id="unitPrice"
                type="number"
                placeholder="0.00"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="mt-1"
                step="0.01"
                min="0"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddLineItem}
              disabled={addLineItemMutation.isPending}
            >
              {addLineItemMutation.isPending ? "Adding..." : "Add Item"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
