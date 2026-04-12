"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Calendar,
  ClipboardList,
  BarChart3,
  Users,
  Settings,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";

const mainNav = [
  { label: "仪表盘", href: "/", icon: LayoutDashboard },
  { label: "论文池", href: "/papers", icon: BookOpen },
  { label: "组会", href: "/sessions", icon: Calendar },
  { label: "排班", href: "/schedule", icon: ClipboardList },
  { label: "统计", href: "/stats", icon: BarChart3 },
];

const adminNav = [
  { label: "成员管理", href: "/admin/members", icon: Users },
  { label: "系统设置", href: "/admin/settings", icon: Settings },
];

export function NavSidebar({ role }: { role: string }) {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  return (
    <aside className="flex h-screen w-60 flex-col border-r border-border-gray bg-white">
      <div className="p-6">
        <span className="font-cal text-xl text-charcoal">论文汇报</span>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {mainNav.map(({ label, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
              isActive(href)
                ? "bg-light-gray font-medium text-charcoal"
                : "text-mid-gray hover:bg-light-gray hover:text-charcoal"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}

        {role === "ADMIN" && (
          <>
            <Separator className="my-3" />
            <p className="mb-1 px-3 text-xs font-medium uppercase tracking-wider text-mid-gray">
              Admin
            </p>
            {adminNav.map(({ label, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive(href)
                    ? "bg-light-gray font-medium text-charcoal"
                    : "text-mid-gray hover:bg-light-gray hover:text-charcoal"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
          </>
        )}
      </nav>
    </aside>
  );
}
