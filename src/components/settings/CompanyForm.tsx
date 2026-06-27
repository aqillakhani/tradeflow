"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/trpc";
import { TRADE_TYPE_LABELS, US_TIMEZONES } from "@/lib/constants";

const companySchema = z.object({
  name: z.string().min(1, "Company name is required").max(100),
  address: z.string().max(200).optional(),
  phone: z.string().max(20).optional(),
  email: z.string().email("Invalid email").or(z.literal("")).optional(),
  tradeType: z.enum(["HVAC", "PLUMBING", "ELECTRICAL", "GENERAL"]).optional(),
  timezone: z.string().optional(),
});

type CompanyFormValues = z.infer<typeof companySchema>;

export function CompanyForm() {
  const utils = api.useUtils();
  const { data: tenant, isLoading } = api.tenant.getCurrent.useQuery();

  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    values: tenant
      ? {
          name: tenant.name,
          address: tenant.address ?? "",
          phone: tenant.phone ?? "",
          email: tenant.email ?? "",
          tradeType: tenant.tradeType ?? undefined,
          timezone: tenant.timezone ?? undefined,
        }
      : undefined,
  });

  const updateMutation = api.tenant.update.useMutation({
    onSuccess: () => {
      toast.success("Company settings saved");
      utils.tenant.getCurrent.invalidate();
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  function onSubmit(values: CompanyFormValues) {
    updateMutation.mutate({
      name: values.name,
      address: values.address || undefined,
      phone: values.phone || undefined,
      email: values.email || undefined,
      tradeType: values.tradeType,
      timezone: values.timezone,
    });
  }

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Company Profile</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Company Name *</Label>
              <Input
                id="name"
                {...form.register("name")}
                placeholder="Johnson HVAC LLC"
              />
              {form.formState.errors.name && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="tradeType">Trade Type</Label>
              <Select
                value={form.watch("tradeType") ?? ""}
                onValueChange={(val) =>
                  form.setValue(
                    "tradeType",
                    val as CompanyFormValues["tradeType"]
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select trade type" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TRADE_TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                {...form.register("email")}
                placeholder="office@johnsonhvac.com"
              />
              {form.formState.errors.email && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                {...form.register("phone")}
                placeholder="(555) 123-4567"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                {...form.register("address")}
                placeholder="123 Main St, Anytown, USA"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="timezone">Timezone</Label>
              <Select
                value={form.watch("timezone") ?? ""}
                onValueChange={(val) => { if (val) form.setValue("timezone", val); }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select timezone" />
                </SelectTrigger>
                <SelectContent>
                  {US_TIMEZONES.map((tz) => (
                    <SelectItem key={tz} value={tz}>
                      {tz.replace("_", " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
