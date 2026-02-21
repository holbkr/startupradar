"use client";
import { useRouter } from "next/navigation";
import { useAuth } from "@/stores/auth";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/utils";
import { LogOut, Bell } from "lucide-react";

export function Header() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b bg-background/95 backdrop-blur px-6">
      <div>
        <h2 className="text-sm text-muted-foreground">
          {user?.tenant_name || "IRIA Platform"}
        </h2>
      </div>
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon"><Bell className="h-4 w-4" /></Button>
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">
            {user ? getInitials(`${user.first_name} ${user.last_name}`) : "?"}
          </div>
          <div className="hidden sm:block text-sm">
            <p className="font-medium">{user?.first_name} {user?.last_name}</p>
            <p className="text-xs text-muted-foreground">{user?.role.replace("_", " ")}</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
