"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import type { AuditLog, SecurityIncident, PaginatedResponse } from "@/types";
import { useAuth } from "@/stores/auth";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const SEVERITY_COLORS: Record<string, "secondary" | "warning" | "destructive"> = {
  LOW: "secondary",
  MEDIUM: "warning",
  HIGH: "destructive",
  CRITICAL: "destructive",
};

const STATUS_VARIANTS: Record<string, "secondary" | "warning" | "success" | "destructive"> = {
  OPEN: "destructive",
  INVESTIGATING: "warning",
  RESOLVED: "success",
  CLOSED: "secondary",
};

export default function AuditPage() {
  useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [incidents, setIncidents] = useState<SecurityIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [incidentsLoading, setIncidentsLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const fetchLogs = () => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (actionFilter) params.action = actionFilter;
    if (userSearch) params.user_email = userSearch;
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    api
      .get<PaginatedResponse<AuditLog>>("/audit/logs/", { params })
      .then((r) => setLogs(r.data.results))
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  };

  const fetchIncidents = () => {
    setIncidentsLoading(true);
    api
      .get<PaginatedResponse<SecurityIncident>>("/audit/incidents/")
      .then((r) => setIncidents(r.data.results))
      .catch(() => setIncidents([]))
      .finally(() => setIncidentsLoading(false));
  };

  useEffect(() => {
    fetchLogs();
  }, [actionFilter, userSearch, dateFrom, dateTo]);

  useEffect(() => {
    fetchIncidents();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Audit Logs</h1>
        <p className="text-muted-foreground">
          View system activity and security events
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-4 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <label className="text-sm font-medium mb-1 block">User Email</label>
              <Input
                placeholder="Search by user email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
            </div>
            <div className="w-full sm:w-40">
              <label className="text-sm font-medium mb-1 block">Action Type</label>
              <Select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
              >
                <option value="">All actions</option>
                <option value="CREATE">Create</option>
                <option value="UPDATE">Update</option>
                <option value="DELETE">Delete</option>
                <option value="LOGIN">Login</option>
                <option value="LOGOUT">Logout</option>
              </Select>
            </div>
            <div className="w-full sm:w-40">
              <label className="text-sm font-medium mb-1 block">Date From</label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>
            <div className="w-full sm:w-40">
              <label className="text-sm font-medium mb-1 block">Date To</label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button onClick={fetchLogs}>Apply Filters</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>User Email</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Resource Type</TableHead>
                  <TableHead>Resource ID</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>IP Address</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(log.timestamp)}
                    </TableCell>
                    <TableCell>{log.user_email}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{log.action}</Badge>
                    </TableCell>
                    <TableCell>{log.resource_type}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {log.resource_id || "—"}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {log.description || "—"}
                    </TableCell>
                    <TableCell>{log.ip_address || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {!loading && logs.length === 0 && (
            <p className="text-center py-8 text-muted-foreground">
              No audit logs found.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Security Incidents</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="incidents">
            <TabsList>
              <TabsTrigger value="incidents">Incidents</TabsTrigger>
            </TabsList>
            <TabsContent value="incidents" className="mt-4">
              {incidentsLoading ? (
                <div className="flex justify-center py-20">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Severity</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Resolution</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {incidents.map((inc) => (
                      <TableRow key={inc.id}>
                        <TableCell className="font-medium">{inc.title}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              SEVERITY_COLORS[inc.severity] ?? "secondary"
                            }
                          >
                            {inc.severity}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              STATUS_VARIANTS[inc.status] ?? "secondary"
                            }
                          >
                            {inc.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatDate(inc.created_at)}</TableCell>
                        <TableCell className="max-w-[200px] truncate">
                          {inc.resolution || "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {!incidentsLoading && incidents.length === 0 && (
                <p className="text-center py-8 text-muted-foreground">
                  No security incidents found.
                </p>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
