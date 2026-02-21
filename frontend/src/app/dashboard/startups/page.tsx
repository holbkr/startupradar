"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import type { PaginatedResponse, Startup } from "@/types";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus } from "lucide-react";

const STAGE_OPTIONS = [
  { value: "IDEA", label: "Idea" },
  { value: "MVP", label: "MVP" },
  { value: "SEED", label: "Seed" },
  { value: "EARLY", label: "Early Stage" },
  { value: "GROWTH", label: "Growth" },
  { value: "SCALE", label: "Scale" },
  { value: "MATURE", label: "Mature" },
];

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-") || `startup-${Date.now().toString(36)}`;
}

export default function StartupsPage() {
  useAuth();
  const [data, setData] = useState<PaginatedResponse<Startup> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState({ limit: 10, offset: 0 });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    stage: "IDEA" as const,
    industry: "",
    website: "",
    city: "",
    country: "Azerbaijan",
    team_size: 1,
  });

  const fetchStartups = () => {
    setLoading(true);
    api
      .get<PaginatedResponse<Startup>>("/startups/", {
        params: { limit: page.limit, offset: page.offset, search: search || undefined },
      })
      .then((r) => setData(r.data))
      .catch(() => setData({ count: 0, next: null, previous: null, results: [] }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStartups();
  }, [page.limit, page.offset, search]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = {
      ...form,
      slug: slugify(form.name),
    };
    api
      .post("/startups/", payload)
      .then(() => {
        setDialogOpen(false);
        setForm({
          name: "",
          description: "",
          stage: "IDEA",
          industry: "",
          website: "",
          city: "",
          country: "",
          team_size: 1,
        });
        fetchStartups();
      })
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  const startups = data?.results ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Startups</h1>
          <p className="text-muted-foreground">Manage startups in the ecosystem</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Startup
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Startup List</CardTitle>
          <CardDescription>Search and browse startups</CardDescription>
          <Input
            placeholder="Search by name, description, tags..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage((p) => ({ ...p, offset: 0 }));
            }}
            className="max-w-sm mt-2"
          />
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Industry</TableHead>
                  <TableHead>Team Size</TableHead>
                  <TableHead>Verified</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {startups.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No startups found
                    </TableCell>
                  </TableRow>
                ) : (
                  startups.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell>{s.stage}</TableCell>
                      <TableCell>{s.industry}</TableCell>
                      <TableCell>{s.team_size}</TableCell>
                      <TableCell>
                        <Badge variant={s.is_verified ? "success" : "secondary"}>
                          {s.is_verified ? "Verified" : "Pending"}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(s.created_at)}</TableCell>
                      <TableCell>
                        <Button variant="link" size="sm" asChild>
                          <Link href={`/dashboard/startups/${s.id}`}>View</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
          {data && data.count > page.limit && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Showing {page.offset + 1}-{Math.min(page.offset + page.limit, data.count)} of {data.count}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.previous}
                  onClick={() => setPage((p) => ({ ...p, offset: Math.max(0, p.offset - p.limit) }))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.next}
                  onClick={() => setPage((p) => ({ ...p, offset: p.offset + p.limit }))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="New Startup">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Name</label>
            <Input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Startup name"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <Textarea
              required
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Brief description"
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Stage</label>
            <Select
              value={form.stage}
              onChange={(e) => setForm((f) => ({ ...f, stage: e.target.value }))}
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
              required
              value={form.industry}
              onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value }))}
            >
              <option value="">Select industry</option>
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
              value={form.website}
              onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
              placeholder="https://example.com"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">City</label>
              <Input
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                placeholder="City"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Country</label>
              <Input
                value={form.country}
                onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
                placeholder="Country"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Team Size</label>
            <Input
              type="number"
              min={1}
              value={form.team_size}
              onChange={(e) => setForm((f) => ({ ...f, team_size: parseInt(e.target.value) || 1 }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Startup"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
