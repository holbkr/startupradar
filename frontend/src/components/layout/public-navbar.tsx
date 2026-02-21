"use client";
import Link from "next/link";
import { useAuth } from "@/stores/auth";
import { Button } from "@/components/ui/button";
import { Rocket } from "lucide-react";

export function PublicNavbar() {
  const { user } = useAuth();
  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl">
          <Rocket className="h-6 w-6 text-primary" />
          <span>IRIA Platform</span>
        </Link>
        <div className="hidden md:flex items-center gap-6 text-sm">
          <Link href="/startups" className="text-muted-foreground hover:text-foreground transition-colors">Startups</Link>
          <Link href="/careers" className="text-muted-foreground hover:text-foreground transition-colors">Careers</Link>
          <Link href="/changelog" className="text-muted-foreground hover:text-foreground transition-colors">Updates</Link>
        </div>
        <div className="flex items-center gap-2">
          {user ? (
            <Link href="/dashboard"><Button size="sm">Dashboard</Button></Link>
          ) : (
            <>
              <Link href="/login"><Button variant="ghost" size="sm">Sign In</Button></Link>
              <Link href="/register"><Button size="sm">Get Started</Button></Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
