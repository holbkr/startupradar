"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import type { Application, PaginatedResponse } from "@/types";
import { useAuth } from "@/stores/auth";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";

function statusVariant(s: string) {
  switch (s) {
    case "ACCEPTED":
      return "success";
    case "DRAFT":
      return "secondary";
    case "REJECTED":
    case "WITHDRAWN":
      return "destructive";
    case "UNDER_REVIEW":
    case "WAITLISTED":
      return "warning";
    case "SUBMITTED":
      return "outline";
    default:
      return "outline";
  }
}

export default function ApplicationsPage() {
  const { hasRole } = useAuth();
  const isReviewer = hasRole("REVIEWER");
  const [data, setData] = useState<PaginatedResponse<Application> | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchApplications = () => {
    setLoading(true);
    api
      .get<PaginatedResponse<Application>>("/programs/applications/")
      .then((r) => setData(r.data))
      .catch(() => setData({ count: 0, next: null, previous: null, results: [] }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleReview = (applicationId: string, status: "ACCEPTED" | "REJECTED") => {
    api
      .post(`/programs/applications/${applicationId}/review/`, { status })
      .then(() => fetchApplications())
      .catch(() => {});
  };

  const applications = data?.results ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Applications</h1>
        <p className="text-muted-foreground">View and manage program applications</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Applications</CardTitle>
          <CardDescription>Program applications across all programs</CardDescription>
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
                  <TableHead>Program</TableHead>
                  <TableHead>Startup</TableHead>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submitted</TableHead>
                  {isReviewer && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell>
                      <Link href={`/dashboard/programs/${app.program}`} className="text-primary hover:underline">
                        {app.program_name ?? "—"}
                      </Link>
                    </TableCell>
                    <TableCell>{app.startup_name ?? "—"}</TableCell>
                    <TableCell>
                      <Link href={`/dashboard/applications/${app.id}`} className="text-primary hover:underline">
                        {app.applicant_name ?? "—"}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(app.status)}>{app.status.replace("_", " ")}</Badge>
                    </TableCell>
                    <TableCell>{app.submitted_at ? formatDate(app.submitted_at) : "—"}</TableCell>
                    {isReviewer && (
                      <TableCell>
                        {(app.status === "SUBMITTED" || app.status === "UNDER_REVIEW") && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => handleReview(app.id, "ACCEPTED")}
                            >
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleReview(app.id, "REJECTED")}
                            >
                              Reject
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {!loading && applications.length === 0 && (
            <p className="text-muted-foreground text-center py-12">No applications found</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
