import Link from "next/link";
import { Rocket } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t bg-muted/40">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <Link href="/" className="flex items-center gap-2 font-bold text-lg mb-3">
              <Rocket className="h-5 w-5 text-primary" /> IRIA Platform
            </Link>
            <p className="text-sm text-muted-foreground">Empowering Azerbaijan&apos;s innovation ecosystem with a secure, data-driven platform.</p>
          </div>
          <div>
            <h4 className="font-semibold mb-3">Platform</h4>
            <div className="flex flex-col gap-2 text-sm text-muted-foreground">
              <Link href="/startups" className="hover:text-foreground">Startups</Link>
              <Link href="/careers" className="hover:text-foreground">Careers</Link>
              <Link href="/changelog" className="hover:text-foreground">Changelog</Link>
            </div>
          </div>
          <div>
            <h4 className="font-semibold mb-3">Resources</h4>
            <div className="flex flex-col gap-2 text-sm text-muted-foreground">
              <Link href="/api/v1/docs/" className="hover:text-foreground">API Docs</Link>
              <Link href="/register" className="hover:text-foreground">Register</Link>
            </div>
          </div>
          <div>
            <h4 className="font-semibold mb-3">Security</h4>
            <p className="text-sm text-muted-foreground">RBAC, MFA, end-to-end encryption, full audit logging. GDPR-ready.</p>
          </div>
        </div>
        <div className="border-t mt-8 pt-6 text-center text-sm text-muted-foreground">
          &copy; {new Date().getFullYear()} IRIA Innovation Platform. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
