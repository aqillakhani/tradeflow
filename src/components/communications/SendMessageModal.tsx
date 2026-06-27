"use client";

import { useEffect, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/trpc";
import { Search } from "lucide-react";

const messageSchema = z.object({
  type: z.enum(["SMS", "EMAIL"]),
  customerId: z.string().min(1, "Customer is required"),
  to: z.string().min(1, "Recipient is required"),
  subject: z.string().optional(),
  body: z.string().min(1, "Message body is required").max(2000),
  templateId: z.string().optional(),
});

type MessageFormValues = z.infer<typeof messageSchema>;

interface SendMessageModalProps {
  open: boolean;
  onClose: () => void;
}

interface CustomerSearchResult {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
}

export function SendMessageModal({ open, onClose }: SendMessageModalProps) {
  const utils = api.useUtils();
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerResults, setCustomerResults] = useState<
    CustomerSearchResult[]
  >([]);
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerSearchResult | null>(null);
  const [messageType, setMessageType] = useState<"SMS" | "EMAIL">("SMS");

  const form = useForm<MessageFormValues>({
    resolver: zodResolver(messageSchema),
    defaultValues: {
      type: "SMS",
      customerId: "",
      to: "",
      subject: "",
      body: "",
      templateId: "",
    },
  });

  const { data: customers } = api.customer.list.useQuery(
    {
      page: 1,
      limit: 10,
      search: customerSearch || undefined,
    },
    { enabled: customerSearch.length > 0 }
  );

  const { data: templates } = api.communication.templateList.useQuery();

  useEffect(() => {
    if (customers) {
      setCustomerResults(customers.items as any);
    }
  }, [customers]);

  const smssMutation = api.communication.sendSMS.useMutation({
    onSuccess: () => {
      toast.success("SMS sent");
      utils.communication.list.invalidate();
      form.reset();
      setSelectedCustomer(null);
      setCustomerSearch("");
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const emailMutation = api.communication.sendEmail.useMutation({
    onSuccess: () => {
      toast.success("Email sent");
      utils.communication.list.invalidate();
      form.reset();
      setSelectedCustomer(null);
      setCustomerSearch("");
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleTemplateSelect = (templateId: unknown) => {
    if (typeof templateId !== "string" || !templateId) return;
    const template = templates?.find((t) => t.id === templateId);
    if (template) {
      form.setValue("body", template.body);
      if (messageType === "EMAIL" && template.subject) {
        form.setValue("subject", template.subject);
      }
    }
  };

  const handleSubmit = form.handleSubmit((data) => {
    if (!selectedCustomer) {
      toast.error("Please select a customer");
      return;
    }

    if (messageType === "SMS") {
      smssMutation.mutate({
        customerId: selectedCustomer.id,
        to: data.to,
        body: data.body,
      });
    } else {
      emailMutation.mutate({
        customerId: selectedCustomer.id,
        to: data.to,
        subject: data.subject || "No Subject",
        body: data.body,
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Send Message</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Message Type Tabs */}
          <Tabs
            value={messageType}
            onValueChange={(val) => {
              setMessageType(val as "SMS" | "EMAIL");
              form.setValue("type", val as "SMS" | "EMAIL");
            }}
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="SMS">SMS</TabsTrigger>
              <TabsTrigger value="EMAIL">Email</TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Customer Select */}
          <div className="space-y-2">
            <Label htmlFor="customer">Customer</Label>
            {selectedCustomer ? (
              <div className="flex items-center justify-between p-2 border rounded-md bg-gray-50">
                <span className="font-medium">
                  {selectedCustomer.firstName} {selectedCustomer.lastName}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedCustomer(null);
                    setCustomerSearch("");
                    form.setValue("customerId", "");
                    form.setValue("to", "");
                  }}
                >
                  Clear
                </Button>
              </div>
            ) : (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search customers..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className="pl-9"
                />
                {customerResults.length > 0 && (
                  <div className="absolute z-10 mt-1 w-full border rounded-md bg-white shadow-lg">
                    {customerResults.map((customer) => (
                      <button
                        key={customer.id}
                        type="button"
                        className="w-full px-3 py-2 text-left hover:bg-gray-100 border-b last:border-b-0"
                        onClick={() => {
                          setSelectedCustomer(customer);
                          form.setValue("customerId", customer.id);
                          form.setValue(
                            "to",
                            messageType === "SMS"
                              ? customer.phone || ""
                              : customer.email || ""
                          );
                          setCustomerSearch("");
                          setCustomerResults([]);
                        }}
                      >
                        {customer.firstName} {customer.lastName}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Template Picker */}
          {templates && templates.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="template">Templates</Label>
              <Select onValueChange={(val) => handleTemplateSelect(val)}>
                <SelectTrigger id="template">
                  <SelectValue placeholder="Select template..." />
                </SelectTrigger>
                <SelectContent>
                  {templates.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Recipient */}
          <div className="space-y-2">
            <Label htmlFor="to">
              {messageType === "SMS" ? "Phone Number" : "Email Address"}
            </Label>
            <Input
              id="to"
              placeholder={messageType === "SMS" ? "+1 (555) 000-0000" : "email@example.com"}
              {...form.register("to")}
              readOnly={!!selectedCustomer}
            />
            {form.formState.errors.to && (
              <p className="text-sm text-red-600">
                {form.formState.errors.to.message}
              </p>
            )}
          </div>

          {/* Subject (Email only) */}
          {messageType === "EMAIL" && (
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                placeholder="Message subject"
                {...form.register("subject")}
              />
            </div>
          )}

          {/* Body */}
          <div className="space-y-2">
            <Label htmlFor="body">Message</Label>
            <Textarea
              id="body"
              placeholder="Type your message..."
              {...form.register("body")}
              rows={5}
            />
            {form.formState.errors.body && (
              <p className="text-sm text-red-600">
                {form.formState.errors.body.message}
              </p>
            )}
          </div>

          {/* Submit */}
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
              disabled={smssMutation.isPending || emailMutation.isPending}
              className="flex-1"
            >
              {smssMutation.isPending || emailMutation.isPending
                ? "Sending..."
                : "Send Message"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
