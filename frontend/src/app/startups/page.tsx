"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import type { LandingPage, PaginatedResponse } from "@/types";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Footer } from "@/components/layout/footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, Rocket } from "lucide-react";

export default function StartupCatalogue() {
  const [pages, setPages] = useState<LandingPage[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<PaginatedResponse<LandingPage>>("/pages/", { params: { search } })
      .then((r) => setPages(r.data.results))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search]);

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <div className="container mx-auto px-4 py-12 flex-1">
        <div className="max-w-2xl mx-auto text-center mb-10">
          <h1 className="text-4xl font-bold">Startup Catalogue</h1>
          <p className="mt-3 text-muted-foreground">Explore innovative startups in the ecosystem</p>
          <div className="relative mt-6">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input className="pl-10" placeholder="Search startups..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : pages.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <Rocket className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No startups published yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pages.map((p) => (
              <Link key={p.id} href={`/startups/${p.slug}`}>
                <Card className="hover:shadow-lg transition-shadow h-full">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Rocket className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{p.startup_name}</h3>
                        <Badge variant="secondary" className="text-xs">{p.status}</Badge>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{p.meta_description}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
