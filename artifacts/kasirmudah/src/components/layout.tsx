import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, Package, PieChart, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location, setLocation] = useLocation();

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Products', href: '/products', icon: Package },
    { name: 'Analytics', href: '/analytics', icon: PieChart },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background">
      <aside className="w-full md:w-[240px] bg-sidebar border-r border-sidebar-border flex-shrink-0 flex flex-col shadow-sm z-10">
        <div className="p-6">
          <h1 className="font-bold text-xl text-primary tracking-tight">KasirMudah</h1>
          <p className="text-xs text-muted-foreground mt-1 tracking-wider uppercase font-semibold">Editorial Utility</p>
        </div>

        <nav className="flex-1 flex flex-col gap-2 p-4 overflow-y-auto">
          {navigation.map((item) => {
            // Treat /dashboard as active if it's analytics
            const isActive = location === item.href || (item.name === 'Analytics' && location === '/dashboard') || (item.name === 'Dashboard' && location === '/dashboard-alt');
            return (
              <Link
                key={item.name}
                href={item.name === 'Analytics' ? '/dashboard' : item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-all duration-200 text-sm",
                  isActive
                    ? "bg-accent text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon className={cn("w-5 h-5", isActive ? "text-primary" : "text-muted-foreground")} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          <Button 
            className="w-full rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-md h-12 text-sm font-bold tracking-wide"
            onClick={() => setLocation('/')}
          >
            <Plus className="w-5 h-5 mr-2" />
            New Transaction
          </Button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-background">
        {children}
      </main>
    </div>
  );
}
