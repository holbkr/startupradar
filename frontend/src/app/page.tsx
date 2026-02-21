import Link from "next/link";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Rocket, Shield, BarChart3, Users, TrendingUp, Globe } from "lucide-react";

const FEATURES = [
  { icon: Rocket, title: "Startup Registry", desc: "Centralized startup profiles with stage tracking and metrics." },
  { icon: Globe, title: "IT Company Registry", desc: "Resident and non-resident company management in one place." },
  { icon: Users, title: "Program Applications", desc: "Online applications for incubation and acceleration programs." },
  { icon: TrendingUp, title: "Investment Module", desc: "Connect funds with startups through a transparent pipeline." },
  { icon: BarChart3, title: "KPI Dashboard", desc: "Real-time analytics and decision support for the ecosystem." },
  { icon: Shield, title: "Enterprise Security", desc: "RBAC, MFA, encryption, audit logs — compliance-ready." },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <section className="flex-1 flex flex-col items-center justify-center text-center px-4 py-24 bg-gradient-to-b from-primary/5 to-background">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
            Innovation & Ecosystem<br />
            <span className="text-primary">Management Platform</span>
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
            A secure, multi-tenant platform empowering Azerbaijan&apos;s innovation ecosystem — connecting startups, investors, programs, and government bodies in one unified system.
          </p>
          <div className="mt-8 flex items-center justify-center gap-4">
            <Link href="/register"><Button size="lg">Get Started</Button></Link>
            <Link href="/startups"><Button variant="outline" size="lg">Explore Startups</Button></Link>
          </div>
        </div>
      </section>

      <section className="py-20 px-4">
        <div className="container mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Platform Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <Card key={f.title} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <f.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold text-lg">{f.title}</h3>
                  <p className="text-sm text-muted-foreground mt-2">{f.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-primary text-primary-foreground">
        <div className="container mx-auto text-center px-4">
          <h2 className="text-3xl font-bold">Built for Security</h2>
          <p className="mt-4 text-primary-foreground/80 max-w-xl mx-auto">
            Role-based access, multi-factor authentication, encrypted data at rest, full audit trail. Designed for government-grade compliance.
          </p>
        </div>
      </section>
      <Footer />
    </div>
  );
}
