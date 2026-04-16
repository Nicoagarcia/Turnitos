import { Link, useLocation } from "wouter";
import { ReactNode } from "react";
import { Scissors, CalendarDays, Wrench, LayoutDashboard, ExternalLink, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOwnerLogout, getOwnerAuthCheckQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

interface ManageLayoutProps {
  children: ReactNode;
  barbershopSlug: string;
  barbershopName?: string;
}

export function ManageLayout({ children, barbershopSlug, barbershopName }: ManageLayoutProps) {
  const [location, navigate] = useLocation();
  const queryClient = useQueryClient();
  const base = `/manage/${barbershopSlug}`;

  const logoutMutation = useOwnerLogout({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getOwnerAuthCheckQueryKey(barbershopSlug) });
      navigate(`/manage/${barbershopSlug}/login`);
    },
  });

  const navItems = [
    { href: base, label: "Panel", icon: LayoutDashboard },
    { href: `${base}/appointments`, label: "Turnos", icon: CalendarDays },
    { href: `${base}/services`, label: "Servicios", icon: Wrench },
  ];

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden border-b bg-card p-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2 text-primary">
          <Scissors size={20} />
          <span className="font-serif font-bold text-lg">{barbershopName || "Mi Peluquería"}</span>
        </div>
      </div>

      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r bg-card h-[100dvh] sticky top-0">
        <div className="p-6 border-b">
          <div className="flex items-center gap-3 text-primary">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Scissors size={24} />
            </div>
            <div>
              <div className="font-serif font-bold text-base leading-tight">{barbershopName || "Mi Peluquería"}</div>
              <div className="text-xs text-muted-foreground font-medium">Panel del dueño</div>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== base && location.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t space-y-2">
          <Button variant="outline" className="w-full justify-start text-sm" asChild>
            <Link href={`/book/${barbershopSlug}`}>
              <ExternalLink size={16} className="mr-2" />
              Ver página de reservas
            </Link>
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start text-sm text-muted-foreground hover:text-destructive"
            onClick={() => logoutMutation.mutate(barbershopSlug)}
            disabled={logoutMutation.isPending}
          >
            <LogOut size={16} className="mr-2" />
            Cerrar sesión
          </Button>
        </div>
      </aside>

      {/* Mobile Nav Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 border-t bg-card z-50 flex items-center justify-around p-2">
        {navItems.map((item) => {
          const isActive = location === item.href || (item.href !== base && location.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 p-2 rounded-lg text-xs font-medium transition-colors ${isActive ? "text-primary" : "text-muted-foreground"}`}
            >
              <Icon size={20} />
              {item.label}
            </Link>
          );
        })}
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        <div className="flex-1 p-4 md:p-8 max-w-5xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
