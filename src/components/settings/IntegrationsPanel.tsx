"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CreditCard, BookOpen, MapPin, Brain, CheckCircle, XCircle } from "lucide-react";
import { isStripeLive } from "@/lib/stripe";
import { isQuickBooksLive } from "@/lib/quickbooks";
import { isMapsLive } from "@/lib/maps";
import { isAILive } from "@/lib/ai";

interface IntegrationCardProps {
  name: string;
  description: string;
  icon: React.ReactNode;
  connected: boolean;
  onConnect?: () => void;
}

function IntegrationCard({ name, description, icon, connected, onConnect }: IntegrationCardProps) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-gray-100 p-2">{icon}</div>
            <div>
              <h3 className="font-medium text-gray-900">{name}</h3>
              <p className="text-sm text-gray-500 mt-0.5">{description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {connected ? (
              <Badge className="bg-green-100 text-green-700">
                <CheckCircle className="mr-1 h-3 w-3" />
                Connected
              </Badge>
            ) : (
              <Badge className="bg-gray-100 text-gray-500">
                <XCircle className="mr-1 h-3 w-3" />
                Not Connected
              </Badge>
            )}
          </div>
        </div>
        <div className="mt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={!onConnect}
            onClick={onConnect}
          >
            {connected ? "Manage" : "Connect"}
          </Button>
          {!onConnect && (
            <span className="ml-2 text-xs text-gray-400">
              Add API keys to .env.local to enable
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function IntegrationsPanel() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">
        Connect external services to extend TradeFlow&apos;s capabilities. Add API keys to your environment variables to enable integrations.
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        <IntegrationCard
          name="Stripe Connect"
          description="Accept payments, process credit cards, and manage payouts to your bank account."
          icon={<CreditCard className="h-5 w-5 text-indigo-600" />}
          connected={isStripeLive()}
        />
        <IntegrationCard
          name="QuickBooks Online"
          description="Two-way sync for invoices, customers, and payments with your accounting software."
          icon={<BookOpen className="h-5 w-5 text-green-600" />}
          connected={isQuickBooksLive()}
        />
        <IntegrationCard
          name="Google Maps"
          description="Geocode addresses, show map previews, and optimize technician routing."
          icon={<MapPin className="h-5 w-5 text-red-500" />}
          connected={isMapsLive()}
        />
        <IntegrationCard
          name="AI Assistant (OpenAI)"
          description="Smart scheduling suggestions, estimate generation, and automated message drafting."
          icon={<Brain className="h-5 w-5 text-purple-600" />}
          connected={isAILive()}
        />
      </div>

      <Separator className="my-6" />

      <div className="rounded-md bg-blue-50 p-4 text-sm text-blue-700">
        <p className="font-medium">Need help setting up integrations?</p>
        <p className="mt-1">
          Add the required API keys to your <code className="bg-blue-100 px-1 rounded">.env.local</code> file and restart the development server. Each integration will automatically detect its API keys and switch from mock to live mode.
        </p>
      </div>
    </div>
  );
}
