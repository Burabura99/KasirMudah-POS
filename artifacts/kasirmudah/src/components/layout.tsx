import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Calculator, LayoutDashboard, Package, History, Store } from "lucide-react";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  const navigation = [
    { name: 'POS Kasir', href: '/', icon: Calculator },
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Produk', href: '/products', icon: Package },
    { name: 'Riwayat', href: '/history', icon: History },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background">
      <aside className="w-full md:w-64 bg-card border-b md:border-b-0 md:border-r flex-shrink-0">
        <div className="p-4 md:p-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">KasirMudah</h1>
            <p className="text-xs text-muted-foreground">Warung Pintar</p>
          </div>
        </div>

        <nav className="flex md:flex-col gap-1 p-2 md:p-4 overflow-x-auto md:overflow-visible">
          {navigation.map((item) => {
            const isActive = location === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors whitespace-nowrap md:whitespace-normal",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="flex-1 flex flex-col h-[calc(100vh-80px)] md:h-screen overflow-hidden">
        {children}
      </main>
    </div>
  );
}
