"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import type { Company, PaginatedResponse } from "@/types";
import { useAuth } from "@/stores/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, Plus } from "lucide-react";

export default function CompaniesPage() {
  useAuth();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    tin: "",
    company_type: "RESIDENT" as "RESIDENT" | "NON_RESIDENT",
    description: "",
    industry: "",
    website: "",
    city: "",
    country: "",
    address: "",
    contact_email: "",
    contact_phone: "",
    employee_count: 0,
    registration_number: "",
  });

  useEffect(() => {
    setLoading(true);
    api
      .get<PaginatedResponse<Company>>("/companies/", {
        params: search ? { search } : undefined,
      })
      .then((r) => setCompanies(r.data.results))
      .catch(() => setCompanies([]))
      .finally(() => setLoading(false));
  }, [search]);

  const handleSubmit = () => {
    setSubmitting(true);
    api
      .post("/companies/", {
        ...form,
        employee_count: form.employee_count || 0,
      })
      .then(() => {
        setDialogOpen(false);
        setForm({
          name: "",
          tin: "",
          company_type: "RESIDENT",
          description: "",
          industry: "",
          website: "",
          city: "",
          country: "",
          address: "",
          contact_email: "",
          contact_phone: "",
          employee_count: 0,
          registration_number: "",
        });
        return api.get<PaginatedResponse<Company>>("/companies/", {
          params: search ? { search } : undefined,
        });
      })
      .then((r) => setCompanies(r.data.results))
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  const getDocumentUrl = (file: string) => {
    if (!file) return "#";
    if (file.startsWith("http")) return file;
    return `${API_BASE}${file.startsWith("/") ? "" : "/"}${file}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Companies</h1>
          <p className="text-muted-foreground">
            Manage companies in the ecosystem
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Company
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-10"
              placeholder="Search companies..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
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
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Industry</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Employees</TableHead>
                  <TableHead>Verified</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {companies.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          c.company_type === "RESIDENT"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {c.company_type}
                      </Badge>
                    </TableCell>
                    <TableCell>{c.industry || "—"}</TableCell>
                    <TableCell>{c.city || "—"}</TableCell>
                    <TableCell>{c.employee_count ?? "—"}</TableCell>
                    <TableCell>
                      <Badge
                        variant={c.is_verified ? "success" : "secondary"}
                      >
                        {c.is_verified ? "Verified" : "Pending"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/dashboard/companies/${c.id}`}>View</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {!loading && companies.length === 0 && (
            <p className="text-center py-8 text-muted-foreground">
              No companies found.
            </p>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="New Company"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Name</label>
              <Input
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="Company name"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">TIN</label>
              <Input
                value={form.tin}
                onChange={(e) =>
                  setForm((f) => ({ ...f, tin: e.target.value }))
                }
                placeholder="Tax ID"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-1 block">Company Type</label>
            <Select
              value={form.company_type}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  company_type: e.target.value as "RESIDENT" | "NON_RESIDENT",
                }))
              }
            >
              <option value="RESIDENT">Resident</option>
              <option value="NON_RESIDENT">Non-Resident</option>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium mb-1 block">Description</label>
            <Textarea
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
              placeholder="Company description"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Industry</label>
              <Input
                value={form.industry}
                onChange={(e) =>
                  setForm((f) => ({ ...f, industry: e.target.value }))
                }
                placeholder="Industry"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Website</label>
              <Input
                value={form.website}
                onChange={(e) =>
                  setForm((f) => ({ ...f, website: e.target.value }))
                }
                placeholder="https://..."
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">City</label>
              <Input
                value={form.city}
                onChange={(e) =>
                  setForm((f) => ({ ...f, city: e.target.value }))
                }
                placeholder="City"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Country</label>
              <Input
                value={form.country}
                onChange={(e) =>
                  setForm((f) => ({ ...f, country: e.target.value }))
                }
                placeholder="Country"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-1 block">Address</label>
            <Input
              value={form.address}
              onChange={(e) =>
                setForm((f) => ({ ...f, address: e.target.value }))
              }
              placeholder="Full address"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">
                Contact Email
              </label>
              <Input
                type="email"
                value={form.contact_email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, contact_email: e.target.value }))
                }
                placeholder="email@company.com"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">
                Contact Phone
              </label>
              <Input
                value={form.contact_phone}
                onChange={(e) =>
                  setForm((f) => ({ ...f, contact_phone: e.target.value }))
                }
                placeholder="+123..."
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">
                Employee Count
              </label>
              <Input
                type="number"
                min={0}
                value={form.employee_count || ""}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    employee_count: parseInt(e.target.value, 10) || 0,
                  }))
                }
                placeholder="0"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">
                Registration Number
              </label>
              <Input
                value={form.registration_number}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    registration_number: e.target.value,
                  }))
                }
                placeholder="Reg. number"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? "Creating..." : "Create Company"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
