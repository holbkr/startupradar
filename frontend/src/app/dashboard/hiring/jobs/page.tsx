"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import type { JobPosting, PaginatedResponse } from "@/types";
import { useAuth } from "@/stores/auth";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
} from "@/components/ui/dialog";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Plus } from "lucide-react";

const JOB_TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"] as const;
const EXPERIENCE_LEVELS = ["JUNIOR", "MID", "SENIOR", "LEAD"] as const;

function statusVariant(s: string) {
  switch (s) {
    case "OPEN":
      return "success";
    case "DRAFT":
      return "secondary";
    case "CLOSED":
    case "FILLED":
      return "destructive";
    case "PAUSED":
      return "warning";
    default:
      return "outline";
  }
}

interface NewJobForm {
  title: string;
  description: string;
  requirements: string;
  responsibilities: string;
  job_type: string;
  experience_level: string;
  location: string;
  is_remote: boolean;
  salary_min: string;
  salary_max: string;
  skills_required: string;
  deadline: string;
}

const initialForm: NewJobForm = {
  title: "",
  description: "",
  requirements: "",
  responsibilities: "",
  job_type: "FULL_TIME",
  experience_level: "MID",
  location: "",
  is_remote: false,
  salary_min: "",
  salary_max: "",
  skills_required: "",
  deadline: "",
};

export default function JobsPage() {
  useAuth();
  const [data, setData] = useState<PaginatedResponse<JobPosting> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<NewJobForm>(initialForm);
  const [submitting, setSubmitting] = useState(false);

  const fetchJobs = () => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (search) params.search = search;
    api
      .get<PaginatedResponse<JobPosting>>("/hiring/jobs/", { params })
      .then((r) => setData(r.data))
      .catch(() => setData({ count: 0, next: null, previous: null, results: [] }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchJobs();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = {
      title: form.title,
      description: form.description,
      requirements: form.requirements,
      responsibilities: form.responsibilities,
      job_type: form.job_type,
      experience_level: form.experience_level,
      location: form.location,
      is_remote: form.is_remote,
      salary_min: form.salary_min ? Number(form.salary_min) : undefined,
      salary_max: form.salary_max ? Number(form.salary_max) : undefined,
      skills_required: form.skills_required
        ? form.skills_required.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      deadline: form.deadline || undefined,
    };
    api
      .post("/hiring/jobs/", payload)
      .then(() => {
        setDialogOpen(false);
        setForm(initialForm);
        fetchJobs();
      })
      .finally(() => setSubmitting(false));
  };

  const jobs = data?.results ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Job Postings</h1>
          <p className="text-muted-foreground">Manage your job listings</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> New Job
        </Button>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <Input
          placeholder="Search jobs..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      <Card>
        <CardHeader>
          <CardTitle>All Jobs</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Experience</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Applications</TableHead>
                  <TableHead>Deadline</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jobs.map((job) => (
                  <TableRow key={job.id}>
                    <TableCell>
                      <Link
                        href={`/dashboard/hiring/jobs/${job.id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {job.title}
                      </Link>
                    </TableCell>
                    <TableCell>{job.job_type.replace("_", " ")}</TableCell>
                    <TableCell>{job.experience_level}</TableCell>
                    <TableCell>{job.is_remote ? "Remote" : job.location || "—"}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(job.status)}>{job.status}</Badge>
                    </TableCell>
                    <TableCell>{job.applications_count ?? 0}</TableCell>
                    <TableCell>{job.deadline ? formatDate(job.deadline) : "—"}</TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/dashboard/hiring/jobs/${job.id}`}>View</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {!loading && jobs.length === 0 && (
            <p className="text-muted-foreground text-center py-12">No jobs found</p>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="New Job" className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Title</label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Job title"
              required
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Description</label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Job description"
              rows={3}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Requirements</label>
            <Textarea
              value={form.requirements}
              onChange={(e) => setForm({ ...form, requirements: e.target.value })}
              placeholder="Requirements"
              rows={3}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Responsibilities</label>
            <Textarea
              value={form.responsibilities}
              onChange={(e) => setForm({ ...form, responsibilities: e.target.value })}
              placeholder="Responsibilities"
              rows={3}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Job Type</label>
              <Select
                value={form.job_type}
                onChange={(e) => setForm({ ...form, job_type: e.target.value })}
              >
                {JOB_TYPES.map((t) => (
                  <option key={t} value={t}>{t.replace("_", " ")}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Experience Level</label>
              <Select
                value={form.experience_level}
                onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
              >
                {EXPERIENCE_LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Location</label>
              <Input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="City, Country"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_remote}
                  onChange={(e) => setForm({ ...form, is_remote: e.target.checked })}
                  className="h-4 w-4 rounded border-input"
                />
                <span className="text-sm">Remote</span>
              </label>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Salary Min</label>
              <Input
                type="number"
                value={form.salary_min}
                onChange={(e) => setForm({ ...form, salary_min: e.target.value })}
                placeholder="0"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Salary Max</label>
              <Input
                type="number"
                value={form.salary_max}
                onChange={(e) => setForm({ ...form, salary_max: e.target.value })}
                placeholder="0"
              />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Skills Required (comma-separated)</label>
            <Input
              value={form.skills_required}
              onChange={(e) => setForm({ ...form, skills_required: e.target.value })}
              placeholder="React, TypeScript, Node.js"
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Deadline</label>
            <Input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Job"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
