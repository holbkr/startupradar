"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import type { Company } from "@/types";
import { useAuth } from "@/stores/auth";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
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
import { ArrowLeft, Pencil, Download } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api/v1", "") || "";

function getDocumentUrl(file: string) {
  if (!file) return "#";
  if (file.startsWith("http")) return file;
  return `${API_BASE}${file.startsWith("/") ? "" : "/"}${file}`;
}

export default function CompanyDetailPage() {
  const params = useParams();
  const id = params.id as string;
  useAuth();

  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editForm, setEditForm] = useState({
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
    if (!id) return;
    setLoading(true);
    api
      .get<Company>(`/companies/${id}/`)
      .then((r) => {
        setCompany(r.data);
        const c = r.data;
        setEditForm({
          name: c.name,
          tin: c.tin,
          company_type: c.company_type,
          description: c.description || "",
          industry: c.industry || "",
          website: c.website || "",
          city: c.city || "",
          country: c.country || "",
          address: c.address || "",
          contact_email: c.contact_email || "",
          contact_phone: c.contact_phone || "",
          employee_count: c.employee_count ?? 0,
          registration_number: c.registration_number || "",
        });
      })
      .catch(() => setCompany(null))
      .finally(() => setLoading(false));
  }, [id]);

  const handleEditSubmit = () => {
    if (!company) return;
    setSubmitting(true);
    api
      .patch(`/companies/${company.id}/`, {
        ...editForm,
        employee_count: editForm.employee_count ?? 0,
      })
      .then((r) => {
        setCompany(r.data);
        setEditOpen(false);
      })
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!company) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" asChild>
          <Link href="/dashboard/companies">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Companies
          </Link>
        </Button>
        <p className="text-muted-foreground">Company not found.</p>
      </div>
    );
  }

  const c = company;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/companies">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{c.name}</h1>
            <p className="text-muted-foreground">{c.industry || "No industry"}</p>
          </div>
        </div>
        <Button onClick={() => setEditOpen(true)}>
          <Pencil className="h-4 w-4 mr-2" />
          Edit
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Employees</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{c.employee_count ?? "—"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Annual Revenue</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {c.annual_revenue != null
                ? c.annual_revenue.toLocaleString()
                : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Founded</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {c.founded_year ?? "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Status</CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant={c.is_verified ? "success" : "secondary"}>
              {c.is_verified ? "Verified" : "Pending"}
            </Badge>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Company Info */}
        <Card>
          <CardHeader>
            <CardTitle>Company Information</CardTitle>
            <CardDescription>Basic details and contact</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <span className="text-sm text-muted-foreground">Type</span>
              <p>
                <Badge variant={c.company_type === "RESIDENT" ? "default" : "secondary"}>
                  {c.company_type}
                </Badge>
              </p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">TIN</span>
              <p className="font-medium">{c.tin || "—"}</p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">Description</span>
              <p className="text-sm">{c.description || "—"}</p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">Website</span>
              <p>
                {c.website ? (
                  <a
                    href={c.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    {c.website}
                  </a>
                ) : (
                  "—"
                )}
              </p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">Location</span>
              <p className="font-medium">
                {[c.city, c.country].filter(Boolean).join(", ") || "—"}
              </p>
              {c.address && <p className="text-sm text-muted-foreground">{c.address}</p>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-sm text-muted-foreground">Email</span>
                <p className="text-sm">{c.contact_email || "—"}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Phone</span>
                <p className="text-sm">{c.contact_phone || "—"}</p>
              </div>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">Registration Number</span>
              <p className="font-medium">{c.registration_number || "—"}</p>
            </div>
          </CardContent>
        </Card>

        {/* Services & Certifications */}
        <Card>
          <CardHeader>
            <CardTitle>Services & Certifications</CardTitle>
            <CardDescription>Offered services and certifications</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <span className="text-sm text-muted-foreground block mb-2">Services</span>
                {c.services && c.services.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {c.services.map((s, i) => (
                      <Badge key={i} variant="secondary">
                        {s}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No services listed</p>
                )}
              </div>
              <div>
                <span className="text-sm text-muted-foreground block mb-2">Certifications</span>
                {c.certifications && c.certifications.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {c.certifications.map((cert, i) => (
                      <Badge key={i} variant="outline">
                        {cert}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No certifications</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Documents */}
      <Card>
        <CardHeader>
          <CardTitle>Documents</CardTitle>
          <CardDescription>Uploaded documents</CardDescription>
        </CardHeader>
        <CardContent>
          {c.documents && c.documents.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Uploaded</TableHead>
                  <TableHead className="text-right">Download</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {c.documents.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell className="font-medium">{doc.title}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{doc.document_type}</Badge>
                    </TableCell>
                    <TableCell>{formatDate(doc.uploaded_at)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <a
                          href={getDocumentUrl(doc.file)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Download className="h-4 w-4" />
                        </a>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground">No documents uploaded</p>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} title="Edit Company">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Name</label>
              <Input
                value={editForm.name}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="Company name"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">TIN</label>
              <Input
                value={editForm.tin}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, tin: e.target.value }))
                }
                placeholder="Tax ID"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-1 block">Company Type</label>
            <Select
              value={editForm.company_type}
              onChange={(e) =>
                setEditForm((f) => ({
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
              value={editForm.description}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, description: e.target.value }))
              }
              placeholder="Company description"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Industry</label>
              <Input
                value={editForm.industry}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, industry: e.target.value }))
                }
                placeholder="Industry"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Website</label>
              <Input
                value={editForm.website}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, website: e.target.value }))
                }
                placeholder="https://..."
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">City</label>
              <Input
                value={editForm.city}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, city: e.target.value }))
                }
                placeholder="City"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Country</label>
              <Input
                value={editForm.country}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, country: e.target.value }))
                }
                placeholder="Country"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-1 block">Address</label>
            <Input
              value={editForm.address}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, address: e.target.value }))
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
                value={editForm.contact_email}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, contact_email: e.target.value }))
                }
                placeholder="email@company.com"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">
                Contact Phone
              </label>
              <Input
                value={editForm.contact_phone}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, contact_phone: e.target.value }))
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
                value={editForm.employee_count || ""}
                onChange={(e) =>
                  setEditForm((f) => ({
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
                value={editForm.registration_number}
                onChange={(e) =>
                  setEditForm((f) => ({
                    ...f,
                    registration_number: e.target.value,
                  }))
                }
                placeholder="Reg. number"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditSubmit} disabled={submitting}>
              {submitting ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
