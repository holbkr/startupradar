"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import type { Startup } from "@/types";
import { useAuth } from "@/stores/auth";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog } from "@/components/ui/dialog";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { ArrowLeft, Pencil } from "lucide-react";

const STAGE_OPTIONS = [
  { value: "IDEA", label: "Idea" },
  { value: "MVP", label: "MVP" },
  { value: "SEED", label: "Seed" },
  { value: "EARLY", label: "Early Stage" },
  { value: "GROWTH", label: "Growth" },
  { value: "SCALE", label: "Scale" },
  { value: "MATURE", label: "Mature" },
];

const INDUSTRY_OPTIONS = [
  { value: "FINTECH", label: "FinTech" },
  { value: "HEALTHTECH", label: "HealthTech" },
  { value: "EDTECH", label: "EdTech" },
  { value: "AGRITECH", label: "AgriTech" },
  { value: "AI_ML", label: "AI / ML" },
  { value: "IOT", label: "IoT" },
  { value: "ECOMMERCE", label: "E-Commerce" },
  { value: "SAAS", label: "SaaS" },
  { value: "CYBERSECURITY", label: "Cybersecurity" },
  { value: "CLEANTECH", label: "CleanTech" },
  { value: "OTHER", label: "Other" },
];

export default function StartupDetailPage() {
  const params = useParams();
  const router = useRouter();
  useAuth();
  const id = params.id as string;
  const [startup, setStartup] = useState<Startup | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    description: "",
    stage: "IDEA" as Startup["stage"],
    industry: "",
    website: "",
    city: "",
    country: "",
    team_size: 1,
  });

  useEffect(() => {
    if (!id) return;
    api
      .get<Startup>(`/startups/${id}/`)
      .then((r) => {
        setStartup(r.data);
        setEditForm({
          name: r.data.name,
          description: r.data.description,
          stage: r.data.stage,
          industry: r.data.industry,
          website: r.data.website ?? "",
          city: r.data.city ?? "",
          country: r.data.country ?? "",
          team_size: r.data.team_size,
        });
      })
      .catch(() => router.push("/dashboard/startups"))
      .finally(() => setLoading(false));
  }, [id, router]);

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    api
      .patch(`/startups/${id}/`, editForm)
      .then((r) => {
        setStartup(r.data);
        setEditOpen(false);
      })
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  const metricsChartData =
    startup?.recent_metrics?.map((m) => ({
      metric_type: m.metric_type || m.custom_name || "Metric",
      value: Number(m.value),
    })) ?? [];

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!startup) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/startups">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">{startup.name}</h1>
          <p className="text-muted-foreground">{startup.slug}</p>
        </div>
        <Button onClick={() => setEditOpen(true)}>
          <Pencil className="h-4 w-4 mr-2" />
          Edit
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Team Size</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{startup.team_size}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Stage</CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant="secondary">{startup.stage}</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Industry</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{startup.industry}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Verified</CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant={startup.is_verified ? "success" : "secondary"}>
              {startup.is_verified ? "Verified" : "Pending"}
            </Badge>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Basic Info</CardTitle>
            <CardDescription>Startup details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-muted-foreground">{startup.description}</p>
            {startup.website && (
              <p className="text-sm">
                <span className="text-muted-foreground">Website: </span>
                <a
                  href={startup.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {startup.website}
                </a>
              </p>
            )}
            <p className="text-sm">
              <span className="text-muted-foreground">Location: </span>
              {[startup.city, startup.country].filter(Boolean).join(", ") || "—"}
            </p>
            <p className="text-sm">
              <span className="text-muted-foreground">Founder: </span>
              {startup.founder_name}
            </p>
            <p className="text-sm text-muted-foreground">
              Created {formatDate(startup.created_at)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Stage History</CardTitle>
            <CardDescription>Timeline of stage changes</CardDescription>
          </CardHeader>
          <CardContent>
            {!startup.stage_history?.length ? (
              <p className="text-sm text-muted-foreground">No stage changes yet</p>
            ) : (
              <div className="relative">
                <div className="absolute left-3 top-0 bottom-0 w-px bg-border" />
                <div className="space-y-4">
                  {[...(startup.stage_history || [])]
                    .sort(
                      (a, b) =>
                        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
                    )
                    .reverse()
                    .map((h) => (
                      <div key={h.id} className="relative pl-8">
                        <div className="absolute left-1.5 top-1.5 h-3 w-3 rounded-full bg-primary" />
                        <div className="text-sm">
                          <span className="font-medium">{h.from_stage}</span>
                          <span className="mx-2 text-muted-foreground">→</span>
                          <span className="font-medium">{h.to_stage}</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {formatDate(h.created_at)}
                          {h.changed_by_name && ` • by ${h.changed_by_name}`}
                        </p>
                        {h.notes && (
                          <p className="text-sm text-muted-foreground mt-1">{h.notes}</p>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Metrics</CardTitle>
          <CardDescription>Recent metrics overview</CardDescription>
        </CardHeader>
        <CardContent>
          {metricsChartData.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              No metrics recorded yet
            </p>
          ) : (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metricsChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="metric_type"
                    tick={{ fontSize: 12 }}
                    tickFormatter={(v) => (v.length > 10 ? `${v.slice(0, 8)}…` : v)}
                  />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={editOpen} onClose={() => setEditOpen(false)} title="Edit Startup">
        <form onSubmit={handleUpdate} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Name</label>
            <Input
              required
              value={editForm.name}
              onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Startup name"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <Textarea
              required
              value={editForm.description}
              onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Brief description"
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Stage</label>
            <Select
              value={editForm.stage}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, stage: e.target.value as Startup["stage"] }))
              }
            >
              {STAGE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Industry</label>
            <Select
              value={editForm.industry}
              onChange={(e) => setEditForm((f) => ({ ...f, industry: e.target.value }))}
            >
              {INDUSTRY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Website</label>
            <Input
              type="url"
              value={editForm.website}
              onChange={(e) => setEditForm((f) => ({ ...f, website: e.target.value }))}
              placeholder="https://example.com"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">City</label>
              <Input
                value={editForm.city}
                onChange={(e) => setEditForm((f) => ({ ...f, city: e.target.value }))}
                placeholder="City"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Country</label>
              <Input
                value={editForm.country}
                onChange={(e) => setEditForm((f) => ({ ...f, country: e.target.value }))}
                placeholder="Country"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Team Size</label>
            <Input
              type="number"
              min={1}
              value={editForm.team_size}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, team_size: parseInt(e.target.value) || 1 }))
              }
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
