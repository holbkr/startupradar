"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import type { JobPosting, JobApplication, PaginatedResponse } from "@/types";
import { useAuth } from "@/stores/auth";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Select,
} from "@/components/ui/select";
import { ArrowLeft, Eye } from "lucide-react";

function statusVariant(s: string) {
  switch (s) {
    case "ACCEPTED":
    case "HIRED":
      return "success";
    case "NEW":
    case "SUBMITTED":
      return "outline";
    case "REJECTED":
    case "WITHDRAWN":
      return "destructive";
    case "INTERVIEW":
    case "SHORTLISTED":
      return "warning";
    default:
      return "outline";
  }
}

const STATUS_OPTIONS = ["NEW", "REVIEWING", "SHORTLISTED", "INTERVIEW", "OFFER", "HIRED", "REJECTED", "WITHDRAWN"];

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  useAuth();
  const [job, setJob] = useState<JobPosting | null>(null);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchApplications = () => {
    api
      .get<PaginatedResponse<JobApplication>>(`/hiring/jobs/${id}/applications/`)
      .then((r) => setApplications(r.data.results ?? []))
      .catch(() => {
        api
          .get<PaginatedResponse<JobApplication>>("/hiring/applications/", { params: { job: id } })
          .then((r) => setApplications(r.data.results ?? []))
          .catch(() => setApplications([]));
      });
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      api.get<JobPosting>(`/hiring/jobs/${id}/`),
      api
        .get<PaginatedResponse<JobApplication>>(`/hiring/jobs/${id}/applications/`)
        .catch(() => api.get<PaginatedResponse<JobApplication>>("/hiring/applications/", { params: { job: id }) }),
    ])
      .then(([jobRes, appsRes]) => {
        setJob(jobRes.data);
        setApplications(appsRes.data.results ?? []);
      })
      .catch(() => router.push("/dashboard/hiring/jobs"))
      .finally(() => setLoading(false));
  }, [id, router]);

  const handleStatusChange = (appId: string, status: string) => {
    api
      .patch(`/hiring/applications/${appId}/`, { status })
      .then(() => {
        fetchApplications();
      })
      .catch(() => {});
  };

  if (loading || !job) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" asChild>
          <Link href="/dashboard/hiring/jobs">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{job.title}</CardTitle>
        </CardHeader>
        <CardContent>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 text-sm">
              <p><span className="font-medium text-muted-foreground">Type:</span> {job.job_type.replace("_", " ")}</p>
              <p><span className="font-medium text-muted-foreground">Experience:</span> {job.experience_level}</p>
              <p><span className="font-medium text-muted-foreground">Location:</span> {job.is_remote ? "Remote" : job.location || "—"}</p>
              <p>
                <span className="font-medium text-muted-foreground">Status:</span>{" "}
                <Badge variant={statusVariant(job.status)}>{job.status}</Badge>
              </p>
            </div>
            {job.description && (
              <div className="mt-4">
                <h4 className="font-medium mb-1">Description</h4>
                <p className="text-muted-foreground text-sm whitespace-pre-wrap">{job.description}</p>
              </div>
            )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Applications</CardTitle>
        </CardHeader>
        <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Experience</TableHead>
                  <TableHead>Applied</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell className="font-medium">{app.applicant_name ?? "—"}</TableCell>
                    <TableCell>{app.applicant_email ?? "—"}</TableCell>
                    <TableCell>
                      <Select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        className="w-[140px] h-8 text-sm"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </Select>
                    </TableCell>
                    <TableCell>{app.rating ?? "—"}</TableCell>
                    <TableCell>{app.experience_years ?? "—"} yrs</TableCell>
                    <TableCell>{formatDate(app.created_at)}</TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/dashboard/hiring/applications/${app.id}`}>
                          <Eye className="h-4 w-4 mr-1" /> View
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {applications.length === 0 && (
              <p className="text-muted-foreground text-center py-12">No applications yet</p>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
