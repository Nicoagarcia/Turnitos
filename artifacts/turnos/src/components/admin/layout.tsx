import { Link, useLocation } from "wouter";
import { ReactNode } from "react";
import { Scissors, CalendarDays, Store, LayoutDashboard, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AdminLayoutProps {
  children: ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const [location] = useLocation();

  const navItems = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/appointments", label: "Appointments", icon: CalendarDays },
    { href: "/admin/barbershops", label: "Barbershops", icon: Store },
  ];

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden border-b bg-card p-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2 text-primary">
          <Scissors size={20} />
          <span className="font-serif font-bold text-lg">TurnoFácil Admin</span>
        </div>
      </div>

      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r bg-card h-[100dvh] sticky top-0">
        <div className="p-6 border-b">
          <div className="flex items-center gap-3 text-primary">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Scissors size={24} />
            </div>
            <span className="font-serif font-bold text-xl leading-tight">TurnoFácil<br/><span className="text-sm font-sans font-medium text-muted-foreground">Admin Panel</span></span>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/admin" && location.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t">
          <Button variant="ghost" className="w-full justify-start text-muted-foreground" asChild>
            <Link href="/">
              <LogOut size={18} className="mr-2" />
              Exit to Site
            </Link>
          </Button>
        </div>
      </aside>

      {/* Mobile Nav Bar (Bottom) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 border-t bg-card z-50 flex items-center justify-around p-2 pb-safe">
        {navItems.map((item) => {
          const isActive = location === item.href || (item.href !== "/admin" && location.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className={`flex flex-col items-center gap-1 p-2 rounded-lg text-xs font-medium transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
              <Icon size={20} />
              {item.label}
            </Link>
          );
        })}
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        <div className="flex-1 p-4 md:p-8 max-w-6xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
