import type { ReactNode } from "react";
import {
  BarChart3,
  Settings,
  UsersRound,
  UserRoundCog,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ViewId } from "@/components/shell/navItems";
import type { AdminModalId } from "@/components/shell/navItems";

interface BackOfficeWorkspaceProps {
  currentView: ViewId;
  userRole: string;
  onNavigate: (view: string) => void;
  onOpenAdminModal: (modal: AdminModalId) => void;
  children: ReactNode;
}

const SECTIONS: Array<{
  id: Extract<ViewId, "admin-management" | "user-access" | "settings" | "reports">;
  label: string;
  description: string;
  icon: LucideIcon;
  roles?: string[];
}> = [
  {
    id: "admin-management",
    label: "User management",
    description: "Users, customers, and job titles",
    icon: UsersRound,
    roles: ["admin", "manager"],
  },
  {
    id: "user-access",
    label: "Access control",
    description: "Roles and permissions",
    icon: UserRoundCog,
    roles: ["admin"],
  },
  {
    id: "settings",
    label: "Settings",
    description: "Profile and preferences",
    icon: Settings,
  },
  {
    id: "reports",
    label: "Reports",
    description: "Business performance",
    icon: BarChart3,
    roles: ["admin", "manager", "salesman"],
  },
];

export function BackOfficeWorkspace({
  currentView,
  userRole,
  onNavigate,
  onOpenAdminModal,
  children,
}: BackOfficeWorkspaceProps) {
  const sections = SECTIONS.filter((section) => !section.roles || section.roles.includes(userRole));

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden xl:flex-row">
      <aside className="shrink-0 border-b bg-muted/20 p-3 xl:w-64 xl:border-b-0 xl:border-e xl:p-4">
        <div className="mb-3 hidden xl:block">
          <h1 className="text-sm font-semibold">Back office</h1>
          <p className="mt-1 text-xs text-muted-foreground">Administration and business tools</p>
        </div>
        <nav aria-label="Back-office sections" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 xl:flex xl:flex-col">
          {sections.map(({ id, label, description, icon: Icon }) => (
            <Button
              key={id}
              type="button"
              variant="ghost"
              aria-current={currentView === id ? "page" : undefined}
              onClick={() => {
                if (id === "reports") onNavigate(id);
                else onOpenAdminModal(id === "admin-management" ? "user-management" : id === "user-access" ? "access-control" : "settings");
              }}
              className={cn(
                "h-auto min-h-11 justify-start gap-2 px-2.5 py-2 text-start",
                currentView === id
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0">
                <span className="block truncate text-xs font-medium">{label}</span>
                <span className="hidden truncate text-[10px] font-normal opacity-75 sm:block">{description}</span>
              </span>
            </Button>
          ))}
        </nav>
      </aside>
      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{children}</main>
    </div>
  );
}
