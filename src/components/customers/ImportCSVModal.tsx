"use client";

import { useState, useCallback } from "react";
import Papa from "papaparse";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/trpc";
import { Upload, AlertTriangle, CheckCircle } from "lucide-react";

interface ParsedRow {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  notes?: string;
  tags: string[];
  source: "GOOGLE" | "YELP" | "ANGI" | "REFERRAL" | "WEBSITE" | "PHONE" | "WALK_IN" | "REPEAT" | "OTHER";
  error?: string;
}

const VALID_SOURCES = [
  "GOOGLE",
  "YELP",
  "ANGI",
  "REFERRAL",
  "WEBSITE",
  "PHONE",
  "WALK_IN",
  "REPEAT",
  "OTHER",
] as const;

interface ImportCSVModalProps {
  open: boolean;
  onClose: () => void;
}

export function ImportCSVModal({ open, onClose }: ImportCSVModalProps) {
  const utils = api.useUtils();
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState("");

  const importMutation = api.customer.importBatch.useMutation({
    onSuccess: (result) => {
      toast.success(
        `Imported ${result.imported} customers, skipped ${result.skipped}`
      );
      utils.customer.list.invalidate();
      setRows([]);
      setFileName("");
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsed: ParsedRow[] = (results.data as Record<string, string>[]).map((r) => {
          const firstName = (r.firstName || r.first_name || r["First Name"] || "").trim();
          const lastName = (r.lastName || r.last_name || r["Last Name"] || "").trim();
          const sourceRaw = (r.source || r.Source || "OTHER").toUpperCase().replace(/ /g, "_");
          const source = VALID_SOURCES.includes(sourceRaw as typeof VALID_SOURCES[number])
            ? (sourceRaw as ParsedRow["source"])
            : "OTHER";
          const tags = (r.tags || r.Tags || "")
            .split(",")
            .map((t: string) => t.trim())
            .filter(Boolean);

          const parsed: ParsedRow = {
            firstName,
            lastName,
            email: (r.email || r.Email || "").trim() || undefined,
            phone: (r.phone || r.Phone || "").trim() || undefined,
            street: (r.street || r.Street || r.address || r.Address || "").trim() || undefined,
            city: (r.city || r.City || "").trim() || undefined,
            state: (r.state || r.State || "").trim() || undefined,
            zip: (r.zip || r.Zip || r.zipCode || "").trim() || undefined,
            notes: (r.notes || r.Notes || "").trim() || undefined,
            tags,
            source,
          };

          if (!firstName || !lastName) {
            parsed.error = "Missing first or last name";
          }

          return parsed;
        });

        setRows(parsed);
      },
    });
  }, []);

  const validRows = rows.filter((r) => !r.error);
  const errorRows = rows.filter((r) => !!r.error);

  function handleImport() {
    if (validRows.length === 0) {
      toast.error("No valid rows to import");
      return;
    }
    importMutation.mutate({ customers: validRows });
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Customers from CSV</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-gray-500">
              Upload a CSV file with columns: firstName, lastName, email, phone,
              street, city, state, zip, tags, source, notes
            </p>
            <Input
              type="file"
              accept=".csv"
              onChange={handleFile}
            />
          </div>

          {rows.length > 0 && (
            <>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-1">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span>{validRows.length} valid</span>
                </div>
                {errorRows.length > 0 && (
                  <div className="flex items-center gap-1">
                    <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    <span>{errorRows.length} with errors (will be skipped)</span>
                  </div>
                )}
                <span className="text-gray-400">from {fileName}</span>
              </div>

              <div className="max-h-64 overflow-y-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.slice(0, 50).map((row, i) => (
                      <TableRow key={i}>
                        <TableCell>
                          {row.firstName} {row.lastName}
                        </TableCell>
                        <TableCell>{row.email ?? "—"}</TableCell>
                        <TableCell>{row.phone ?? "—"}</TableCell>
                        <TableCell>
                          {row.error ? (
                            <Badge variant="destructive">{row.error}</Badge>
                          ) : (
                            <Badge variant="outline">Ready</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {rows.length > 50 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-gray-500">
                          ...and {rows.length - 50} more rows
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setRows([]);
                    setFileName("");
                  }}
                >
                  Clear
                </Button>
                <Button
                  onClick={handleImport}
                  disabled={importMutation.isPending || validRows.length === 0}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  {importMutation.isPending
                    ? "Importing..."
                    : `Import ${validRows.length} Customers`}
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
