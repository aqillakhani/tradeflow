/**
 * PDF generation helpers using @react-pdf/renderer.
 * Called from API routes to generate estimate and invoice PDFs.
 */

import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: "#333" },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 30 },
  companyName: { fontSize: 18, fontWeight: "bold", color: "#1e40af" },
  companyInfo: { fontSize: 9, color: "#666", marginTop: 4 },
  title: { fontSize: 16, fontWeight: "bold", marginBottom: 4 },
  subtitle: { fontSize: 10, color: "#666", marginBottom: 20 },
  sectionTitle: { fontSize: 11, fontWeight: "bold", marginTop: 16, marginBottom: 8, color: "#1e40af" },
  table: { marginTop: 8 },
  tableHeader: { flexDirection: "row", backgroundColor: "#f3f4f6", borderBottomWidth: 1, borderBottomColor: "#d1d5db", paddingVertical: 6, paddingHorizontal: 8 },
  tableRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e5e7eb", paddingVertical: 6, paddingHorizontal: 8 },
  colDesc: { flex: 3 },
  colQty: { flex: 1, textAlign: "right" },
  colPrice: { flex: 1, textAlign: "right" },
  colTotal: { flex: 1, textAlign: "right" },
  headerText: { fontWeight: "bold", fontSize: 9, color: "#374151" },
  totalsSection: { marginTop: 12, alignItems: "flex-end" },
  totalRow: { flexDirection: "row", justifyContent: "flex-end", paddingVertical: 3 },
  totalLabel: { width: 100, textAlign: "right", marginRight: 12, color: "#666" },
  totalValue: { width: 80, textAlign: "right" },
  grandTotal: { fontWeight: "bold", fontSize: 12, borderTopWidth: 2, borderTopColor: "#1e40af", paddingTop: 6, marginTop: 4 },
  notes: { marginTop: 20, padding: 12, backgroundColor: "#f9fafb", borderRadius: 4 },
  notesTitle: { fontWeight: "bold", marginBottom: 4, fontSize: 9, color: "#666" },
  footer: { position: "absolute", bottom: 30, left: 40, right: 40, textAlign: "center", fontSize: 8, color: "#9ca3af" },
  badge: { fontSize: 9, padding: "3 8", borderRadius: 4, color: "#fff" },
  signatureSection: { marginTop: 20 },
  signatureLine: { borderTopWidth: 1, borderTopColor: "#333", width: 200, marginTop: 40 },
  customerInfo: { marginBottom: 16 },
  customerName: { fontWeight: "bold", fontSize: 11 },
  customerDetail: { fontSize: 9, color: "#666", marginTop: 2 },
});

function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

interface CompanyInfo {
  name: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
}

interface CustomerInfo {
  firstName: string;
  lastName: string;
  street?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
}

function CompanyHeader({ company, docType, docNumber }: { company: CompanyInfo; docType: string; docNumber: string }) {
  return React.createElement(View, { style: styles.header },
    React.createElement(View, null,
      React.createElement(Text, { style: styles.companyName }, company.name),
      company.address && React.createElement(Text, { style: styles.companyInfo }, company.address),
      company.phone && React.createElement(Text, { style: styles.companyInfo }, company.phone),
      company.email && React.createElement(Text, { style: styles.companyInfo }, company.email),
    ),
    React.createElement(View, { style: { alignItems: "flex-end" } },
      React.createElement(Text, { style: styles.title }, docType),
      React.createElement(Text, { style: styles.subtitle }, `#${docNumber}`),
    ),
  );
}

function CustomerSection({ customer }: { customer: CustomerInfo }) {
  const address = [customer.street, customer.city, customer.state, customer.zip].filter(Boolean).join(", ");
  return React.createElement(View, { style: styles.customerInfo },
    React.createElement(Text, { style: { fontSize: 9, color: "#666", marginBottom: 2 } }, "BILL TO"),
    React.createElement(Text, { style: styles.customerName }, `${customer.firstName} ${customer.lastName}`),
    address && React.createElement(Text, { style: styles.customerDetail }, address),
  );
}

function LineItemsTable({ items }: { items: LineItem[] }) {
  return React.createElement(View, { style: styles.table },
    React.createElement(View, { style: styles.tableHeader },
      React.createElement(Text, { style: { ...styles.headerText, ...styles.colDesc } }, "Description"),
      React.createElement(Text, { style: { ...styles.headerText, ...styles.colQty } }, "Qty"),
      React.createElement(Text, { style: { ...styles.headerText, ...styles.colPrice } }, "Unit Price"),
      React.createElement(Text, { style: { ...styles.headerText, ...styles.colTotal } }, "Total"),
    ),
    ...items.map((item, i) =>
      React.createElement(View, { key: i, style: styles.tableRow },
        React.createElement(Text, { style: styles.colDesc }, item.description),
        React.createElement(Text, { style: styles.colQty }, String(item.quantity)),
        React.createElement(Text, { style: styles.colPrice }, formatCurrency(item.unitPrice)),
        React.createElement(Text, { style: styles.colTotal }, formatCurrency(item.quantity * item.unitPrice)),
      ),
    ),
  );
}

function TotalsSection({ subtotal, tax, discount, total }: { subtotal: number; tax: number; discount: number; total: number }) {
  return React.createElement(View, { style: styles.totalsSection },
    React.createElement(View, { style: styles.totalRow },
      React.createElement(Text, { style: styles.totalLabel }, "Subtotal"),
      React.createElement(Text, { style: styles.totalValue }, formatCurrency(subtotal)),
    ),
    tax > 0 && React.createElement(View, { style: styles.totalRow },
      React.createElement(Text, { style: styles.totalLabel }, "Tax"),
      React.createElement(Text, { style: styles.totalValue }, formatCurrency(tax)),
    ),
    discount > 0 && React.createElement(View, { style: styles.totalRow },
      React.createElement(Text, { style: styles.totalLabel }, "Discount"),
      React.createElement(Text, { style: styles.totalValue }, `-${formatCurrency(discount)}`),
    ),
    React.createElement(View, { style: { ...styles.totalRow, ...styles.grandTotal } },
      React.createElement(Text, { style: styles.totalLabel }, "Total"),
      React.createElement(Text, { style: { ...styles.totalValue, fontWeight: "bold", fontSize: 12 } }, formatCurrency(total)),
    ),
  );
}

export interface EstimatePDFData {
  company: CompanyInfo;
  customer: CustomerInfo;
  estimateNumber: number;
  status: string;
  options: { name: string; lineItems: LineItem[]; subtotal: number; tax: number; total: number }[];
  subtotal: number;
  tax: number;
  discountAmount: number;
  total: number;
  validUntil?: Date | null;
  notes?: string | null;
  signedAt?: Date | null;
}

export function EstimatePDF(data: EstimatePDFData) {
  const estNumber = String(data.estimateNumber).padStart(3, "0");

  return React.createElement(Document, null,
    React.createElement(Page, { size: "A4", style: styles.page },
      CompanyHeader({ company: data.company, docType: "ESTIMATE", docNumber: `EST-${estNumber}` }),
      CustomerSection({ customer: data.customer }),

      data.validUntil && React.createElement(Text, { style: { fontSize: 9, color: "#666", marginBottom: 12 } },
        `Valid until: ${new Date(data.validUntil).toLocaleDateString()}`
      ),

      ...data.options.map((opt, i) =>
        React.createElement(View, { key: i },
          data.options.length > 1 && React.createElement(Text, { style: styles.sectionTitle }, opt.name),
          LineItemsTable({ items: opt.lineItems }),
          data.options.length > 1 && React.createElement(View, { style: { alignItems: "flex-end", marginTop: 4 } },
            React.createElement(Text, { style: { fontWeight: "bold" } }, `Option Total: ${formatCurrency(opt.total)}`),
          ),
        ),
      ),

      TotalsSection({ subtotal: data.subtotal, tax: data.tax, discount: data.discountAmount, total: data.total }),

      data.notes && React.createElement(View, { style: styles.notes },
        React.createElement(Text, { style: styles.notesTitle }, "Notes"),
        React.createElement(Text, null, data.notes),
      ),

      data.signedAt && React.createElement(View, { style: styles.signatureSection },
        React.createElement(Text, { style: { fontSize: 9, color: "#666" } },
          `Accepted on ${new Date(data.signedAt).toLocaleDateString()}`
        ),
      ),

      React.createElement(Text, { style: styles.footer },
        `${data.company.name} • Thank you for your business`
      ),
    ),
  );
}

export interface InvoicePDFData {
  company: CompanyInfo;
  customer: CustomerInfo;
  invoiceNumber: number;
  status: string;
  lineItems: LineItem[];
  subtotal: number;
  tax: number;
  discountAmount: number;
  total: number;
  amountPaid: number;
  amountDue: number;
  dueDate?: Date | null;
  notes?: string | null;
}

export function InvoicePDF(data: InvoicePDFData) {
  const invNumber = String(data.invoiceNumber).padStart(3, "0");

  return React.createElement(Document, null,
    React.createElement(Page, { size: "A4", style: styles.page },
      CompanyHeader({ company: data.company, docType: "INVOICE", docNumber: `INV-${invNumber}` }),
      CustomerSection({ customer: data.customer }),

      data.dueDate && React.createElement(Text, { style: { fontSize: 9, color: "#666", marginBottom: 12 } },
        `Due date: ${new Date(data.dueDate).toLocaleDateString()}`
      ),

      LineItemsTable({ items: data.lineItems }),
      TotalsSection({ subtotal: data.subtotal, tax: data.tax, discount: data.discountAmount, total: data.total }),

      data.amountPaid > 0 && React.createElement(View, { style: { ...styles.totalRow, marginTop: 8 } },
        React.createElement(Text, { style: { ...styles.totalLabel, color: "#16a34a" } }, "Amount Paid"),
        React.createElement(Text, { style: { ...styles.totalValue, color: "#16a34a" } }, formatCurrency(data.amountPaid)),
      ),

      data.amountDue > 0 && React.createElement(View, { style: { ...styles.totalRow, marginTop: 4 } },
        React.createElement(Text, { style: { ...styles.totalLabel, fontWeight: "bold", color: "#dc2626" } }, "Amount Due"),
        React.createElement(Text, { style: { ...styles.totalValue, fontWeight: "bold", fontSize: 14, color: "#dc2626" } }, formatCurrency(data.amountDue)),
      ),

      data.notes && React.createElement(View, { style: styles.notes },
        React.createElement(Text, { style: styles.notesTitle }, "Notes"),
        React.createElement(Text, null, data.notes),
      ),

      React.createElement(Text, { style: styles.footer },
        `${data.company.name} • Thank you for your business`
      ),
    ),
  );
}
