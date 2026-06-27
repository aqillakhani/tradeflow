"use client";

import Link from "next/link";
import { api } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import {
  COMMUNICATION_TYPE_LABELS,
  COMMUNICATION_TYPE_ICONS,
} from "@/lib/constants";
import {
  MessageSquare,
  Mail,
  Phone,
  StickyNote,
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";

interface CommunicationTimelineProps {
  customerId?: string;
  type?: string;
  customerSearch?: string;
  page?: number;
  onPageChange?: (page: number) => void;
}

function getIconComponent(type: string) {
  switch (type) {
    case "SMS":
      return <MessageSquare className="h-5 w-5 text-blue-500" />;
    case "EMAIL":
      return <Mail className="h-5 w-5 text-purple-500" />;
    case "PHONE_CALL":
      return <Phone className="h-5 w-5 text-green-500" />;
    case "NOTE":
      return <StickyNote className="h-5 w-5 text-yellow-500" />;
    default:
      return <MessageSquare className="h-5 w-5 text-gray-500" />;
  }
}

function getDirectionIcon(direction: string | null) {
  if (!direction) return null;
  if (direction === "INBOUND") {
    return <ArrowLeft className="h-4 w-4 text-blue-600" />;
  }
  return <ArrowRight className="h-4 w-4 text-green-600" />;
}

export function CommunicationTimeline({
  customerId,
  type,
  customerSearch,
  page = 1,
  onPageChange,
}: CommunicationTimelineProps) {
  // Use different queries based on context
  const listQuery = api.communication.list.useQuery(
    {
      page,
      limit: 20,
      type: type as any || undefined,
    },
    { enabled: !customerId }
  );

  const byCustomerQuery = api.communication.listByCustomer.useQuery(
    { customerId: customerId! },
    { enabled: !!customerId }
  );

  const data = customerId ? byCustomerQuery.data : listQuery.data;
  const isLoading = customerId ? byCustomerQuery.isLoading : listQuery.isLoading;

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  if (!data) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <p className="text-gray-500">No communications found.</p>
        </CardContent>
      </Card>
    );
  }

  const items = Array.isArray(data) ? data : data.items || [];
  const totalPages = Array.isArray(data) ? 1 : data.totalPages || 1;

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <p className="text-gray-500">
            {type || customerSearch
              ? "No communications match your filters."
              : "No communications yet."}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {items.map((comm) => (
          <Card key={comm.id} className="overflow-hidden">
            <CardContent className="p-4">
              <div className="flex gap-4">
                {/* Icon */}
                <div className="flex-shrink-0 flex items-center">
                  {getIconComponent(comm.type)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-medium text-gray-900">
                      {comm.customerId}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {COMMUNICATION_TYPE_LABELS[comm.type]}
                    </Badge>
                    {comm.direction && (
                      <div className="flex items-center gap-1">
                        {getDirectionIcon(comm.direction)}
                        <span className="text-xs text-gray-600">
                          {comm.direction === "INBOUND" ? "Inbound" : "Outbound"}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Content Preview */}
                  <p className="text-sm text-gray-700 mb-2 line-clamp-2">
                    {comm.content}
                  </p>

                  {/* Footer */}
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>
                      {formatDistanceToNow(new Date(comm.createdAt), {
                        addSuffix: true,
                      })}
                    </span>
                    {comm.sentBy && (
                      <span>by {comm.sentBy.name || "System"}</span>
                    )}
                  </div>

                  {/* Job Link */}
                  {comm.jobId && (
                    <div className="mt-2">
                      <Link
                        href={`/jobs/${comm.jobId}`}
                        className="text-xs text-blue-600 hover:underline"
                      >
                        Related Job
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Pagination */}
      {!customerId && totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 1}
            onClick={() => onPageChange?.(page - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <span className="text-sm text-gray-600">
            Page {page} of {totalPages}
          </span>

          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange?.(page + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
