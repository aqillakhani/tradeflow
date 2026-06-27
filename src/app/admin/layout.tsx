import Link from "next/link";
import { Providers } from "@/components/providers";

export const metadata = {
  title: "Admin - TradeFlow",
  description: "TradeFlow Platform Admin Panel",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <div className="flex flex-col min-h-screen bg-white">
            {/* Top Bar */}
            <div className="border-b border-gray-200 px-6 py-4">
              <div className="flex items-center justify-between max-w-7xl mx-auto">
                <h1 className="text-2xl font-bold text-gray-900">
                  TradeFlow Admin
                </h1>
                <Link
                  href="/dashboard"
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  Back to App
                </Link>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1">
              <div className="max-w-7xl mx-auto px-6 py-8">{children}</div>
            </div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
