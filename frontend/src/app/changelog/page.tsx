"use client";
import { useEffect, useState } from "react";
import api from "@/lib/api";
import type { FeatureUpdate, PaginatedResponse } from "@/types";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

const TYPE_COLORS: Record<string, "default" | "success" | "warning" | "destructive"> = {
  FEATURE: "success",
  IMPROVEMENT: "default",
  BUGFIX: "warning",
  SECURITY: "destructive",
};

export default function ChangelogPage() {
  const [updates, setUpdates] = useState<FeatureUpdate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<PaginatedResponse<FeatureUpdate>>("/feedback/changelog/")
      .then((r) => setUpdates(r.data.results))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <div className="container mx-auto px-4 py-12 flex-1 max-w-3xl">
        <h1 className="text-4xl font-bold text-center mb-4">Changelog</h1>
        <p className="text-center text-muted-foreground mb-12">Latest updates and improvements to the platform</p>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : (
          <div className="relative">
            <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
            <div className="space-y-8">
              {updates.map((u) => (
                <div key={u.id} className="relative pl-12">
                  <div className="absolute left-2.5 top-1.5 h-3 w-3 rounded-full bg-primary" />
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={TYPE_COLORS[u.update_type] || "outline"}>{u.update_type}</Badge>
                    <span className="text-sm text-muted-foreground">v{u.version}</span>
                    <span className="text-sm text-muted-foreground">{u.published_at ? formatDate(u.published_at) : formatDate(u.created_at)}</span>
                  </div>
                  <h3 className="text-lg font-semibold">{u.title}</h3>
                  <p className="text-muted-foreground mt-1">{u.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
