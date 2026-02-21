"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import type { Program, PaginatedResponse } from "@/types";
import { useAuth } from "@/stores/auth";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog } from "@/components/ui/dialog";

const PROGRAM_TYPES = ["INCUBATION", "ACCELERATION", "MENTORSHIP", "GRANT"] as const;
const STATUS_OPTIONS = ["DRAFT", "OPEN", "CLOSED", "IN_PROGRESS", "COMPLETED"] as const;

function statusVariant(s: string) {
  switch (s) {
    case "OPEN":
      return "success";
    case "DRAFT":
      return "secondary";
    case "CLOSED":
    case "REJECTED":
      return "destructive";
    case "IN_PROGRESS":
      return "warning";
    case "COMPLETED":
    case "ACCEPTED":
      return "default";
    default:
      return "outline";
  }
}

export default function ProgramsPage() {
  const { hasRole } = useAuth();
  const canCreate = hasRole("PLATFORM_ADMIN", "TENANT_ADMIN");
  const [data, setData] = useState<PaginatedResponse<Program> | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    program_type: "INCUBATION" as const,
    description: "",
    eligibility_criteria: "",
    start_date: "",
    end_date: "",
    application_deadline: "",
    max_participants: 100,
    status: "DRAFT" as const,
  });

  const fetchPrograms = () => {
    setLoading(true);
    api
      .get<PaginatedResponse<Program>>("/programs/programs/", {
        params: search ? { search } : undefined,
      })
      .then((r) => setData(r.data))
      .catch(() => setData({ count: 0, next: null, previous: null, results: [] }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPrograms();
  }, [search]);

  const handleCreate = () => {
    setSubmitting(true);
    api
      .post("/programs/programs/", form)
      .then(() => {
        setDialogOpen(false);
        setForm({
          name: "",
          program_type: "INCUBATION",
          description: "",
          eligibility_criteria: "",
          start_date: "",
          end_date: "",
          application_deadline: "",
          max_participants: 100,
          status: "DRAFT",
        });
        fetchPrograms();
      })
      .finally(() => setSubmitting(false));
  };

  const programs = data?.results ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Programs</h1>
          <p className="text-muted-foreground">Manage incubation, acceleration, and mentorship programs</p>
        </div>
        {canCreate && (
          <Button onClick={() => setDialogOpen(true)}>New Program</Button>
        )}
      </div>

      <div className="flex gap-4">
        <Input
          placeholder="Search programs..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {programs.map((p) => (
            <Link key={p.id} href={`/dashboard/programs/${p.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg">{p.name}</CardTitle>
                    <Badge variant={statusVariant(p.status)}>{p.status.replace("_", " ")}</Badge>
                  </div>
                  <CardDescription>
                    <Badge variant="outline" className="mr-2">{p.program_type}</Badge>
                    {p.start_date && p.end_date && (
                      <span>{formatDate(p.start_date)} — {formatDate(p.end_date)}</span>
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {p.application_deadline && (
                    <p className="text-sm text-muted-foreground">
                      Deadline: {formatDate(p.application_deadline)}
                    </p>
                  )}
                  <p className="text-sm">
                    Applications: {(p as Program).total_applications ?? "—"} / {p.max_participants}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {!loading && programs.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground">No programs found</p>
          </CardContent>
        </Card>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="New Program">
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Name</label>
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Program name"
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Program Type</label>
            <Select
              value={form.program_type}
              onChange={(e) => setForm((f) => ({ ...f, program_type: e.target.value as typeof form.program_type }))}
            >
              {PROGRAM_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Description</label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Program description"
              rows={3}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Eligibility Criteria</label>
            <Textarea
              value={form.eligibility_criteria}
              onChange={(e) => setForm((f) => ({ ...f, eligibility_criteria: e.target.value }))}
              placeholder="Eligibility criteria"
              rows={2}
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Start Date</label>
              <Input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">End Date</label>
              <Input
                type="date"
                value={form.end_date}
                onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Application Deadline</label>
              <Input
                type="date"
                value={form.application_deadline}
                onChange={(e) => setForm((f) => ({ ...f, application_deadline: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium mb-1 block">Max Participants</label>
              <Input
                type="number"
                min={1}
                value={form.max_participants}
                onChange={(e) => setForm((f) => ({ ...f, max_participants: Number(e.target.value) || 0 }))}
              />
            </div>
            <div className="flex-1">
              <label className="text-sm font-medium mb-1 block">Status</label>
              <Select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as typeof form.status }))}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s.replace("_", " ")}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={submitting}>
              {submitting ? "Creating..." : "Create Program"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
