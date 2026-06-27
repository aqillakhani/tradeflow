"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  UserCog,
  Settings,
  Wrench,
  Briefcase,
  CalendarClock,
  BookOpen,
  FileText,
  Receipt,
  Target,
  ShieldCheck,
  MessageSquare,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles?: string[];
}

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: <LayoutDashboard className="h-5 w-5" />,
  },
  {
    label: "Jobs",
    href: "/jobs",
    icon: <Briefcase className="h-5 w-5" />,
  },
  {
    label: "Dispatch",
    href: "/dispatch",
    icon: <CalendarClock className="h-5 w-5" />,
    roles: ["OWNER", "OFFICE_MANAGER", "DISPATCHER"],
  },
  {
    label: "Estimates",
    href: "/estimates",
    icon: <FileText className="h-5 w-5" />,
  },
  {
    label: "Invoices",
    href: "/invoices",
    icon: <Receipt className="h-5 w-5" />,
  },
  {
    label: "Leads",
    href: "/leads",
    icon: <Target className="h-5 w-5" />,
  },
  {
    label: "Customers",
    href: "/customers",
    icon: <Users className="h-5 w-5" />,
  },
  {
    label: "Agreements",
    href: "/agreements",
    icon: <ShieldCheck className="h-5 w-5" />,
  },
  {
    label: "PriceBook",
    href: "/pricebook",
    icon: <BookOpen className="h-5 w-5" />,
  },
  {
    label: "Messages",
    href: "/communications",
    icon: <MessageSquare className="h-5 w-5" />,
  },
  {
    label: "Team",
    href: "/users",
    icon: <UserCog className="h-5 w-5" />,
    roles: ["OWNER"],
  },
  {
    label: "Settings",
    href: "/settings",
    icon: <Settings className="h-5 w-5" />,
    roles: ["OWNER"],
  },
];

interface MobileSidebarProps {
  open: boolean;
  onClose: () => void;
  userRole: string;
}

export function MobileSidebar({ open, onClose, userRole }: MobileSidebarProps) {
  const pathname = usePathname();

  const visibleItems = navItems.filter(
    (item) => !item.roles || item.roles.includes(userRole)
  );

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="left" className="w-64 p-0">
        <SheetHeader className="px-6 py-5 border-b">
          <SheetTitle className="flex items-center gap-2">
            <Wrench className="h-6 w-6 text-blue-600" />
            <span>TradeFlow</span>
          </SheetTitle>
        </SheetHeader>

        <nav className="px-3 py-4 space-y-1">
          {visibleItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                )}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
