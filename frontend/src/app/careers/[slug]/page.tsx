"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import api from "@/lib/api";
import type { JobPosting } from "@/types";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { MapPin, Briefcase, Clock, DollarSign } from "lucide-react";
import { formatDate, formatCurrency } from "@/lib/utils";

export default function JobDetailPage() {
  const { slug } = useParams();
  const [job, setJob] = useState<JobPosting | null>(null);
  const [loading, setLoading] = useState(true);
  const [showApply, setShowApply] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);

  useEffect(() => {
    if (!slug) return;
    api.get<JobPosting>(`/hiring/careers/${slug}/`)
      .then((r) => setJob(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  const handleApply = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!job) return;
    setApplying(true);
    const fd = new FormData(e.currentTarget);
    try {
      await api.post(`/hiring/careers/${job.slug}/apply/`, {
        applicant_name: fd.get("name"),
        applicant_email: fd.get("email"),
        applicant_phone: fd.get("phone"),
        cover_letter: fd.get("cover_letter"),
        linkedin_url: fd.get("linkedin"),
        portfolio_url: fd.get("portfolio"),
        experience_years: Number(fd.get("experience")) || undefined,
      });
      setApplied(true);
      setShowApply(false);
    } catch {
      // handle silently
    } finally {
      setApplying(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );

  if (!job) return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <div className="flex-1 flex items-center justify-center text-muted-foreground">Job not found.</div>
      <Footer />
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <div className="container mx-auto px-4 py-12 flex-1 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">{job.title}</h1>
          <p className="text-lg text-muted-foreground mt-1">{job.startup_name}</p>
          <div className="flex gap-4 mt-3 text-sm text-muted-foreground flex-wrap">
            <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{job.is_remote ? "Remote" : job.location}</span>
            <span className="flex items-center gap-1"><Briefcase className="h-4 w-4" />{job.job_type} &middot; {job.experience_level}</span>
            <span className="flex items-center gap-1"><Clock className="h-4 w-4" />{formatDate(job.created_at)}</span>
            {job.salary_min && <span className="flex items-center gap-1"><DollarSign className="h-4 w-4" />{formatCurrency(job.salary_min)} - {formatCurrency(job.salary_max || 0)}</span>}
          </div>
          <div className="flex gap-1.5 mt-4 flex-wrap">
            {job.skills_required.map((s) => <Badge key={s} variant="outline">{s}</Badge>)}
          </div>
          <div className="mt-6">
            {applied ? (
              <p className="text-emerald-600 font-medium">Application submitted successfully!</p>
            ) : (
              <Button onClick={() => setShowApply(true)}>Apply Now</Button>
            )}
          </div>
        </div>

        <div className="grid gap-8">
          <Card>
            <CardHeader><CardTitle>Description</CardTitle></CardHeader>
            <CardContent><p className="whitespace-pre-line text-muted-foreground">{job.description}</p></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Requirements</CardTitle></CardHeader>
            <CardContent><p className="whitespace-pre-line text-muted-foreground">{job.requirements}</p></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Responsibilities</CardTitle></CardHeader>
            <CardContent><p className="whitespace-pre-line text-muted-foreground">{job.responsibilities}</p></CardContent>
          </Card>
          {job.benefits.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Benefits</CardTitle></CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  {job.benefits.map((b) => <li key={b}>{b}</li>)}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Dialog open={showApply} onClose={() => setShowApply(false)} title="Apply for this position">
        <form onSubmit={handleApply} className="space-y-4">
          <div><label className="text-sm font-medium">Full Name</label><Input name="name" required /></div>
          <div><label className="text-sm font-medium">Email</label><Input name="email" type="email" required /></div>
          <div><label className="text-sm font-medium">Phone</label><Input name="phone" /></div>
          <div><label className="text-sm font-medium">Years of Experience</label><Input name="experience" type="number" min={0} /></div>
          <div><label className="text-sm font-medium">LinkedIn URL</label><Input name="linkedin" type="url" /></div>
          <div><label className="text-sm font-medium">Portfolio URL</label><Input name="portfolio" type="url" /></div>
          <div><label className="text-sm font-medium">Cover Letter</label><Textarea name="cover_letter" rows={4} /></div>
          <Button type="submit" className="w-full" disabled={applying}>{applying ? "Submitting..." : "Submit Application"}</Button>
        </form>
      </Dialog>
      <Footer />
    </div>
  );
}
