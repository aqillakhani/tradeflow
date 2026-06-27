"use client";

import { useState } from "react";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Search } from "lucide-react";
import { PriceBookList } from "@/components/pricebook/PriceBookList";
import { PriceBookFormModal } from "@/components/pricebook/PriceBookFormModal";
import {
  PRICEBOOK_CATEGORY_LABELS,
  PRICEBOOK_TRADE_LABELS,
} from "@/lib/constants";

export default function PriceBookPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("");
  const [tradeCategory, setTradeCategory] = useState<string>("");
  const [page, setPage] = useState(1);

  const { data: currentUser } = api.user.getCurrent.useQuery();
  const canManage =
    currentUser?.role === "OWNER" || currentUser?.role === "OFFICE_MANAGER";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">PriceBook</h1>
        {canManage && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Item
          </Button>
        )}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search by name..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <Select
          value={category}
          onValueChange={(val) => {
            setCategory(!val || val === "ALL" ? "" : val);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Categories</SelectItem>
            {Object.entries(PRICEBOOK_CATEGORY_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={tradeCategory}
          onValueChange={(val) => {
            setTradeCategory(!val || val === "ALL" ? "" : val);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="All Trades" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Trades</SelectItem>
            {Object.entries(PRICEBOOK_TRADE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <PriceBookList
        search={search}
        category={category || undefined}
        tradeCategory={tradeCategory || undefined}
        page={page}
        onPageChange={setPage}
      />

      <PriceBookFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
