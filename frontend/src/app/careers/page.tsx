"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import type { JobPosting, PaginatedResponse } from "@/types";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Footer } from "@/components/layout/footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, MapPin, Briefcase, Clock } from "lucide-react";
import { formatDate } from "@/lib/utils";

export default function CareersPage() {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<PaginatedResponse<JobPosting>>("/hiring/careers/", { params: { search } })
      .then((r) => setJobs(r.data.results))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search]);

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <div className="container mx-auto px-4 py-12 flex-1">
        <div className="max-w-2xl mx-auto text-center mb-10">
          <h1 className="text-4xl font-bold">Career Opportunities</h1>
          <p className="mt-3 text-muted-foreground">Find your next role at an innovative startup</p>
          <div className="relative mt-6">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input className="pl-10" placeholder="Search jobs..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : jobs.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No open positions at the moment.</p>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-4">
            {jobs.map((job) => (
              <Link key={job.id} href={`/careers/${job.slug}`}>
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-lg">{job.title}</h3>
                        <p className="text-sm text-muted-foreground">{job.startup_name}</p>
                      </div>
                      <Badge variant="secondary">{job.job_type}</Badge>
                    </div>
                    <div className="flex gap-4 mt-3 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{job.is_remote ? "Remote" : job.location}</span>
                      <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" />{job.experience_level}</span>
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{formatDate(job.created_at)}</span>
                    </div>
                    <div className="flex gap-1.5 mt-3 flex-wrap">
                      {job.skills_required.slice(0, 5).map((s) => <Badge key={s} variant="outline" className="text-xs">{s}</Badge>)}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
