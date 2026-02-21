"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import type { Program, Application } from "@/types";
import { useAuth } from "@/stores/auth";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
    case "OPEN":
    case "ACCEPTED":
      return "success";
    case "DRAFT":
      return "secondary";
    case "CLOSED":
    case "REJECTED":
      return "destructive";
    case "IN_PROGRESS":
    case "UNDER_REVIEW":
    case "WAITLISTED":
      return "warning";
    case "SUBMITTED":
    case "COMPLETED":
    case "WITHDRAWN":
      return "outline";
    default:
      return "outline";
  }
}

export default function ProgramDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [program, setProgram] = useState<Program | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      api.get<Program>(`/programs/programs/${id}/`),
      api.get<{ count: number; next: string | null; previous: string | null; results: Application[] }>(
        `/programs/applications/`,
        { params: { program: id } }
      ),
    ])
      .then(([programRes, appsRes]) => {
        setProgram(programRes.data);
        setApplications(appsRes.data.results);
      })
      .catch(() => router.push("/dashboard/programs"))
      .finally(() => setLoading(false));
  }, [id, router]);

  if (loading || !program) {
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
          <Link href="/dashboard/programs">← Back</Link>
        </Button>
      </div>

      <div>
        <h1 className="text-2xl font-bold">{program.name}</h1>
        <p className="text-muted-foreground">
          <Badge variant="outline" className="mr-2">{program.program_type}</Badge>
          <Badge variant={statusVariant(program.status)}>{program.status.replace("_", " ")}</Badge>
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Applications</CardDescription>
            <CardTitle className="text-2xl">{program.total_applications}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Accepted</CardDescription>
            <CardTitle className="text-2xl">{program.accepted_count}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Max Participants</CardDescription>
            <CardTitle className="text-2xl">{program.max_participants}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Status</CardDescription>
            <CardTitle>
              <Badge variant={statusVariant(program.status)}>{program.status.replace("_", " ")}</Badge>
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Program Details</CardTitle>
          <CardDescription>Full program information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {program.description && (
            <div>
              <h4 className="font-medium mb-1">Description</h4>
              <p className="text-muted-foreground text-sm">{program.description}</p>
            </div>
          )}
          {program.eligibility_criteria && (
            <div>
              <h4 className="font-medium mb-1">Eligibility Criteria</h4>
              <p className="text-muted-foreground text-sm">{program.eligibility_criteria}</p>
            </div>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <p className="text-sm"><span className="font-medium">Start Date:</span> {formatDate(program.start_date)}</p>
            <p className="text-sm"><span className="font-medium">End Date:</span> {formatDate(program.end_date)}</p>
            <p className="text-sm"><span className="font-medium">Application Deadline:</span> {formatDate(program.application_deadline)}</p>
          </div>
          {program.benefits?.length ? (
            <div>
              <h4 className="font-medium mb-2">Benefits</h4>
              <div className="flex flex-wrap gap-2">
                {program.benefits.map((b, i) => (
                  <Badge key={i} variant="secondary">{b}</Badge>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Tabs defaultValue="applications">
        <TabsList>
          <TabsTrigger value="applications">Applications</TabsTrigger>
        </TabsList>
        <TabsContent value="applications">
          <Card>
            <CardHeader>
              <CardTitle>Applications</CardTitle>
              <CardDescription>All applications for this program</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Applicant</TableHead>
                    <TableHead>Startup</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Submitted</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {applications.map((app) => (
                    <TableRow key={app.id}>
                      <TableCell>
                        <Link href={`/dashboard/applications/${app.id}`} className="text-primary hover:underline">
                          {app.applicant_name ?? "—"}
                        </Link>
                      </TableCell>
                      <TableCell>{app.startup_name ?? "—"}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariant(app.status)}>{app.status.replace("_", " ")}</Badge>
                      </TableCell>
                      <TableCell>{app.submitted_at ? formatDate(app.submitted_at) : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {applications.length === 0 && (
                <p className="text-muted-foreground text-center py-8">No applications yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
