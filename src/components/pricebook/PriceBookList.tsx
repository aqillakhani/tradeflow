"use client";

import { useState } from "react";
import { api } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  PRICEBOOK_CATEGORY_LABELS,
  PRICEBOOK_TRADE_LABELS,
} from "@/lib/constants";
import { ChevronLeft, ChevronRight, Eye, EyeOff, Pencil } from "lucide-react";
import { PriceBookFormModal } from "./PriceBookFormModal";
import { toast } from "sonner";

interface PriceBookListProps {
  search?: string;
  category?: string;
  tradeCategory?: string;
  page: number;
  onPageChange: (page: number) => void;
}

export function PriceBookList({
  search,
  category,
  tradeCategory,
  page,
  onPageChange,
}: PriceBookListProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const { data, isLoading } = api.pricebook.list.useQuery({
    page,
    limit: 25,
    search: search || undefined,
    category: category as
      | "SERVICE"
      | "LABOR"
      | "MATERIAL"
      | "BUNDLE"
      | undefined,
    tradeCategory: tradeCategory as
      | "HVAC"
      | "PLUMBING"
      | "ELECTRICAL"
      | "GENERAL"
      | undefined,
    activeOnly: false,
  });

  const utils = api.useUtils();
  const toggleMutation = api.pricebook.toggleActive.useMutation({
    onSuccess: () => {
      utils.pricebook.list.invalidate();
      toast.success("Item status updated");
    },
    onError: (err) => toast.error(err.message),
  });

  const { data: editData } = api.pricebook.getById.useQuery(
    { id: editingId! },
    { enabled: !!editingId }
  );

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!data || data.items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border bg-white py-12">
        <p className="text-gray-500">
          {search || category || tradeCategory
            ? "No items match your filters."
            : "No items yet. Add your first item to get started."}
        </p>
      </div>
    );
  }

  const handleToggleActive = (id: string) => {
    toggleMutation.mutate({ id });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="hidden sm:table-cell">Category</TableHead>
              <TableHead className="hidden md:table-cell">Trade</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="hidden lg:table-cell text-right">
                Cost
              </TableHead>
              <TableHead className="hidden lg:table-cell text-right">
                Margin %
              </TableHead>
              <TableHead className="w-16">Active</TableHead>
              <TableHead className="w-16">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((item) => {
              const marginPercent =
                item.unitPrice > 0
                  ? (
                      ((item.unitPrice - item.unitCost) / item.unitPrice) *
                      100
                    ).toFixed(0) + "%"
                  : "—";

              return (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge variant="outline">
                      {PRICEBOOK_CATEGORY_LABELS[item.category] ?? item.category}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {PRICEBOOK_TRADE_LABELS[item.tradeCategory] ??
                      item.tradeCategory}
                  </TableCell>
                  <TableCell className="text-right">
                    ${item.unitPrice.toFixed(2)}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-right">
                    ${item.unitCost.toFixed(2)}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-right">
                    {marginPercent}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleToggleActive(item.id)}
                      disabled={toggleMutation.isPending}
                    >
                      {item.isActive ? (
                        <Eye className="h-4 w-4" />
                      ) : (
                        <EyeOff className="h-4 w-4 text-gray-400" />
                      )}
                    </Button>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setEditingId(item.id);
                        setEditOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Showing {(page - 1) * data.limit + 1} to{" "}
            {Math.min(page * data.limit, data.total)} of {data.total}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= data.totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {editData && (
        <PriceBookFormModal
          open={editOpen}
          onClose={() => {
            setEditOpen(false);
            setEditingId(null);
          }}
          editData={editData}
        />
      )}
    </div>
  );
}
