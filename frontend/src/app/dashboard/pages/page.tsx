"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import type { PaginatedResponse, LandingPage, Startup } from "@/types";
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

const STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "PUBLISHED", label: "Published" },
  { value: "ARCHIVED", label: "Archived" },
] as const;

function getStatusBadgeVariant(
  status: string
): "secondary" | "success" | "outline" {
  switch (status) {
    case "DRAFT":
      return "secondary";
    case "PUBLISHED":
      return "success";
    case "ARCHIVED":
      return "outline";
    default:
      return "secondary";
  }
}

export default function LandingPagesListPage() {
  useAuth();
  const [data, setData] = useState<PaginatedResponse<LandingPage> | null>(
    null
  );
  const [startups, setStartups] = useState<Startup[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState<string | null>(null);
  const [form, setForm] = useState({
    startup: "",
    meta_title: "",
    meta_description: "",
    slug: "",
    footer_text: "",
  });

  const fetchPages = () => {
    setLoading(true);
    api
      .get<PaginatedResponse<LandingPage>>("/pages/manage/")
      .then((r) => setData(r.data))
      .catch(() =>
        setData({ count: 0, next: null, previous: null, results: [] })
      )
      .finally(() => setLoading(false));
  };

  const fetchStartups = () => {
    api
      .get<PaginatedResponse<Startup>>("/startups/", { params: { limit: 100 } })
      .then((r) => setStartups(r.data.results || []));
  };

  useEffect(() => {
    fetchPages();
  }, []);

  useEffect(() => {
    if (dialogOpen) {
      fetchStartups();
    }
  }, [dialogOpen]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    api
      .post("/pages/manage/", form)
      .then(() => {
        setDialogOpen(false);
        setForm({
          startup: "",
          meta_title: "",
          meta_description: "",
          slug: "",
          footer_text: "",
        });
        fetchPages();
      })
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  const handleStatusChange = (pageId: string, status: string) => {
    setStatusUpdating(pageId);
    api
      .patch(`/pages/manage/${pageId}/`, { status })
      .then(() => fetchPages())
      .catch(() => {})
      .finally(() => setStatusUpdating(null));
  };

  const pages = data?.results ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Landing Pages</h1>
          <p className="text-muted-foreground">
            Manage startup landing pages
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Page
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pages</CardTitle>
          <CardDescription>All landing pages</CardDescription>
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
                  <TableHead>Startup Name</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Published At</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pages.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No landing pages found
                    </TableCell>
                  </TableRow>
                ) : (
                  pages.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">
                        {p.startup_name}
                      </TableCell>
                      <TableCell>{p.slug}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Select
                            value={p.status}
                            onChange={(e) =>
                              handleStatusChange(p.id, e.target.value)
                            }
                            disabled={statusUpdating === p.id}
                            className="w-[120px] h-8"
                          >
                            {STATUS_OPTIONS.map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}
                              </option>
                            ))}
                          </Select>
                          <Badge variant={getStatusBadgeVariant(p.status)}>
                            {p.status}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        {p.published_at
                          ? formatDate(p.published_at)
                          : "—"}
                      </TableCell>
                      <TableCell>{formatDate(p.updated_at)}</TableCell>
                      <TableCell>
                        <Button variant="link" size="sm" asChild>
                          <Link href={`/dashboard/pages/${p.id}`}>Edit</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="New Page">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Startup</label>
            <Select
              required
              value={form.startup}
              onChange={(e) => setForm((f) => ({ ...f, startup: e.target.value }))}
            >
              <option value="">Select startup</option>
              {startups.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Meta Title</label>
            <Input
              value={form.meta_title}
              onChange={(e) =>
                setForm((f) => ({ ...f, meta_title: e.target.value }))
              }
              placeholder="Page meta title"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Meta Description</label>
            <Textarea
              value={form.meta_description}
              onChange={(e) =>
                setForm((f) => ({ ...f, meta_description: e.target.value }))
              }
              placeholder="Meta description for SEO"
              rows={2}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Slug</label>
            <Input
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
              placeholder="url-slug"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Footer Text</label>
            <Textarea
              value={form.footer_text}
              onChange={(e) =>
                setForm((f) => ({ ...f, footer_text: e.target.value }))
              }
              placeholder="Footer content"
              rows={2}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Page"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
