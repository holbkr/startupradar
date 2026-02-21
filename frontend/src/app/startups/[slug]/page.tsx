"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import api from "@/lib/api";
import type { LandingPage } from "@/types";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default function StartupLanding() {
  const { slug } = useParams();
  const [page, setPage] = useState<LandingPage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    api.get<LandingPage>(`/pages/${slug}/`)
      .then((r) => setPage(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );

  if (!page) return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <div className="flex-1 flex items-center justify-center text-muted-foreground">Startup not found.</div>
      <Footer />
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <section className="py-16 px-4 bg-gradient-to-b from-primary/5 to-background text-center">
        <h1 className="text-4xl font-bold">{page.startup_name}</h1>
        <p className="mt-3 text-muted-foreground max-w-xl mx-auto">{page.meta_description}</p>
        <Badge className="mt-3">{page.status}</Badge>
      </section>

      <div className="container mx-auto px-4 py-12 space-y-12">
        {page.sections.filter((s) => s.is_visible).sort((a, b) => a.order - b.order).map((section) => (
          <section key={section.id} className="max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold mb-2">{section.title}</h2>
            {section.subtitle && <p className="text-muted-foreground mb-4">{section.subtitle}</p>}
            {typeof section.content === "object" && section.content.text && (
              <p className="text-muted-foreground leading-relaxed">{String(section.content.text)}</p>
            )}
          </section>
        ))}

        {page.team_members.length > 0 && (
          <section className="max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold mb-6">Team</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {page.team_members.sort((a, b) => a.order - b.order).map((m) => (
                <Card key={m.id}>
                  <CardContent className="p-4 text-center">
                    <div className="h-16 w-16 rounded-full bg-primary/10 mx-auto mb-3 flex items-center justify-center text-xl font-bold text-primary">
                      {m.name.charAt(0)}
                    </div>
                    <h4 className="font-semibold">{m.name}</h4>
                    <p className="text-sm text-muted-foreground">{m.role}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}
      </div>
      <Footer />
    </div>
  );
}
