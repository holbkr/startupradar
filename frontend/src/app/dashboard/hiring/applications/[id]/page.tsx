"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import type { JobApplication, InterviewNote } from "@/types";
import { useAuth } from "@/stores/auth";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, FileText, ExternalLink, Mail, Phone, Briefcase, Star } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api/v1", "") || "";

function getFileUrl(file: string) {
  if (!file) return "#";
  if (file.startsWith("http")) return file;
  return `${API_BASE}${file.startsWith("/") ? "" : "/"}${file}`;
}

function statusVariant(s: string) {
  switch (s) {
    case "HIRED":
    case "OFFER":
      return "success";
    case "NEW":
    case "SUBMITTED":
    case "REVIEWING":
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
const RECOMMENDATIONS = ["HIRE", "NO_HIRE", "MAYBE"];

export default function ApplicationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  useAuth();
  const [application, setApplication] = useState<JobApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [noteForm, setNoteForm] = useState({
    round_name: "",
    notes: "",
    rating: 3,
    recommendation: "MAYBE",
  });
  const [submittingNote, setSubmittingNote] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .get<JobApplication>(`/hiring/applications/${id}/`)
      .then((r) => setApplication(r.data))
      .catch(() => router.push("/dashboard/hiring/jobs"))
      .finally(() => setLoading(false));
  }, [id, router]);

  const handleStatusUpdate = (status: string) => {
    setUpdatingStatus(true);
    api
      .patch(`/hiring/applications/${id}/`, { status })
      .then((r) => setApplication(r.data))
      .finally(() => setUpdatingStatus(false));
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteForm.round_name || !noteForm.notes) return;
    setSubmittingNote(true);
    api
      .post(`/hiring/applications/${id}/interview-notes/`, {
        round_name: noteForm.round_name,
        notes: noteForm.notes,
        rating: noteForm.rating,
        recommendation: noteForm.recommendation,
      })
      .then((r) => {
        setApplication((prev) =>
          prev
            ? {
                ...prev,
                interview_notes: [...(prev.interview_notes ?? []), r.data],
              }
            : prev
        );
        setNoteForm({ round_name: "", notes: "", rating: 3, recommendation: "MAYBE" });
      })
      .catch(() => {})
      .finally(() => setSubmittingNote(false));
  };

  if (loading || !application) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const notes = application.interview_notes ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" asChild>
          <Link href={`/dashboard/hiring/jobs/${application.job}`}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{application.applicant_name}</CardTitle>
            <Badge variant={statusVariant(application.status)}>{application.status}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {application.job_title} at {application.startup_name}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <a href={`mailto:${application.applicant_email}`} className="text-primary hover:underline">
                {application.applicant_email}
              </a>
            </div>
            {application.applicant_phone && (
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>{application.applicant_phone}</span>
              </div>
            )}
            {application.resume && (
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <a
                  href={getFileUrl(application.resume)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline inline-flex items-center gap-1"
                >
                  Resume <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
            {application.portfolio_url && (
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-muted-foreground" />
                <a
                  href={application.portfolio_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline inline-flex items-center gap-1"
                >
                  Portfolio <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
            {application.linkedin_url && (
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground text-sm">LinkedIn</span>
                <a
                  href={application.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline inline-flex items-center gap-1"
                >
                  View <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>
          {application.experience_years != null && (
            <p className="text-sm">
              <span className="font-medium">Experience:</span> {application.experience_years} years
            </p>
          )}
          {application.skills?.length ? (
            <div className="flex flex-wrap gap-1">
              {application.skills.map((s) => (
                <Badge key={s} variant="secondary">{s}</Badge>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {application.cover_letter && (
        <Card>
          <CardHeader>
            <CardTitle>Cover Letter</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground whitespace-pre-wrap">{application.cover_letter}</p>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        <span className="text-sm font-medium self-center">Update status:</span>
        {STATUS_OPTIONS.map((s) => (
          <Button
            key={s}
            variant={application.status === s ? "default" : "outline"}
            size="sm"
            onClick={() => handleStatusUpdate(s)}
            disabled={updatingStatus || application.status === s}
          >
            {s}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Interview Notes</CardTitle>
          <p className="text-sm text-muted-foreground">Add notes from interview rounds</p>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={handleAddNote} className="space-y-4 p-4 rounded-lg border bg-muted/30">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Round Name</label>
                <Input
                  value={noteForm.round_name}
                  onChange={(e) => setNoteForm({ ...noteForm, round_name: e.target.value })}
                  placeholder="e.g. Technical Interview"
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Rating (1-5)</label>
                <Select
                  value={String(noteForm.rating)}
                  onChange={(e) => setNoteForm({ ...noteForm, rating: Number(e.target.value) })}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </Select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Notes</label>
              <Textarea
                value={noteForm.notes}
                onChange={(e) => setNoteForm({ ...noteForm, notes: e.target.value })}
                placeholder="Interview notes..."
                rows={3}
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Recommendation</label>
              <Select
                value={noteForm.recommendation}
                onChange={(e) => setNoteForm({ ...noteForm, recommendation: e.target.value })}
              >
                {RECOMMENDATIONS.map((r) => (
                  <option key={r} value={r}>{r.replace("_", " ")}</option>
                ))}
              </Select>
            </div>
            <Button type="submit" disabled={submittingNote}>
              {submittingNote ? "Adding..." : "Add Interview Note"}
            </Button>
          </form>

          <div className="space-y-3">
            <h4 className="font-medium">Notes Timeline</h4>
            {notes.length === 0 ? (
              <p className="text-muted-foreground text-sm">No interview notes yet</p>
            ) : (
              <div className="space-y-4">
                {notes.map((note: InterviewNote) => (
                  <div key={note.id} className="border-l-2 border-primary pl-4 py-2">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium">{note.round_name}</span>
                      {note.rating != null && (
                        <span className="flex items-center gap-0.5">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {note.rating}/5
                        </span>
                      )}
                      <Badge variant="outline">{note.recommendation.replace("_", " ")}</Badge>
                      <span className="text-muted-foreground">{note.interviewer_name}</span>
                      <span className="text-muted-foreground">{formatDate(note.created_at)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{note.notes}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
