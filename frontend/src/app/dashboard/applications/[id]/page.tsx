"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import type { Application } from "@/types";
import { useAuth } from "@/stores/auth";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api/v1", "") || "";

function getDocumentUrl(file: string) {
  if (!file) return "#";
  if (file.startsWith("http")) return file;
  return `${API_BASE}${file.startsWith("/") ? "" : "/"}${file}`;
}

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

export default function ApplicationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { hasRole } = useAuth();
  const isReviewer = hasRole("REVIEWER");
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .get<Application>(`/programs/applications/${id}/`)
      .then((r) => {
        setApplication(r.data);
        setNotes(r.data.review_notes ?? "");
      })
      .catch(() => router.push("/dashboard/applications"))
      .finally(() => setLoading(false));
  }, [id, router]);

  const handleStatusUpdate = (status: "ACCEPTED" | "REJECTED" | "WAITLISTED") => {
    setSubmitting(true);
    api
      .post(`/programs/applications/${id}/review/`, { status, review_notes: notes })
      .then((r) => {
        setApplication(r.data);
      })
      .finally(() => setSubmitting(false));
  };

  if (loading || !application) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const docs = application.documents ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" asChild>
          <Link href="/dashboard/applications">← Back</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Application Details</CardTitle>
          <CardDescription>
            <Badge variant={statusVariant(application.status)} className="mr-2">
              {application.status.replace("_", " ")}
            </Badge>
            {application.program_name} — {application.startup_name}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2">
            <p className="text-sm"><span className="font-medium">Program:</span>{" "}
              <Link href={`/dashboard/programs/${application.program}`} className="text-primary hover:underline">
                {application.program_name ?? "—"}
              </Link>
            </p>
            <p className="text-sm"><span className="font-medium">Startup:</span> {application.startup_name ?? "—"}</p>
            <p className="text-sm"><span className="font-medium">Applicant:</span> {application.applicant_name ?? "—"}</p>
            <p className="text-sm"><span className="font-medium">Submitted:</span>{" "}
              {application.submitted_at ? formatDate(application.submitted_at) : "—"}
            </p>
          </div>
          {application.motivation && (
            <div>
              <h4 className="font-medium mb-1">Motivation</h4>
              <p className="text-muted-foreground text-sm">{application.motivation}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {isReviewer && (
        <Card>
          <CardHeader>
            <CardTitle>Review</CardTitle>
            <CardDescription>Update application status and add review notes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Notes</label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Review notes..."
                rows={4}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => handleStatusUpdate("ACCEPTED")}
                disabled={submitting || application.status === "ACCEPTED"}
              >
                Accept
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleStatusUpdate("REJECTED")}
                disabled={submitting || application.status === "REJECTED"}
              >
                Reject
              </Button>
              <Button
                variant="outline"
                onClick={() => handleStatusUpdate("WAITLISTED")}
                disabled={submitting || application.status === "WAITLISTED"}
              >
                Waitlist
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Documents</CardTitle>
          <CardDescription>Uploaded documents</CardDescription>
        </CardHeader>
        <CardContent>
          {docs.length > 0 ? (
            <ul className="space-y-2">
              {docs.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between">
                  <span className="text-sm">{doc.title}</span>
                  <a
                    href={getDocumentUrl(doc.file)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline text-sm"
                  >
                    View
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">No documents uploaded</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
