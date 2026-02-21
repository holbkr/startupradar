"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import type { LandingPage, PageSection, TeamMember } from "@/types";
import { useAuth } from "@/stores/auth";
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
import {
  ArrowLeft,
  Pencil,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Eye,
  EyeOff,
} from "lucide-react";

const SECTION_TYPE_OPTIONS = [
  { value: "HERO", label: "Hero" },
  { value: "ABOUT", label: "About" },
  { value: "FEATURES", label: "Features" },
  { value: "GALLERY", label: "Gallery" },
  { value: "CTA", label: "CTA" },
  { value: "STATS", label: "Stats" },
  { value: "TESTIMONIALS", label: "Testimonials" },
  { value: "CONTACT", label: "Contact" },
  { value: "TEAM", label: "Team" },
  { value: "SERVICES", label: "Services" },
  { value: "FAQ", label: "FAQ" },
  { value: "PARTNERS", label: "Partners" },
  { value: "TIMELINE", label: "Timeline" },
  { value: "PRICING", label: "Pricing" },
  { value: "CUSTOM_HTML", label: "Custom HTML" },
];

export default function PageEditorPage() {
  const params = useParams();
  const router = useRouter();
  useAuth();
  const id = params.id as string;

  const [page, setPage] = useState<LandingPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Meta edit
  const [metaForm, setMetaForm] = useState({
    meta_title: "",
    meta_description: "",
    slug: "",
  });

  // Theme
  const [themeForm, setThemeForm] = useState({
    primary_color: "",
    background_color: "",
    font: "",
  });

  // Dialogs
  const [sectionDialogOpen, setSectionDialogOpen] = useState(false);
  const [sectionEditId, setSectionEditId] = useState<string | null>(null);
  const [sectionForm, setSectionForm] = useState({
    section_type: "HERO",
    title: "",
    subtitle: "",
    content: "{}",
  });

  const [memberDialogOpen, setMemberDialogOpen] = useState(false);
  const [memberEditId, setMemberEditId] = useState<string | null>(null);
  const [memberForm, setMemberForm] = useState({
    name: "",
    role: "",
    bio: "",
    linkedin: "",
    order: 0,
  });

  const [navbarLinkForm, setNavbarLinkForm] = useState({ label: "", href: "" });

  const fetchPage = () => {
    if (!id) return;
    setLoading(true);
    api
      .get<LandingPage>(`/pages/manage/${id}/`)
      .then((r) => {
        setPage(r.data);
        setMetaForm({
          meta_title: r.data.meta_title ?? "",
          meta_description: r.data.meta_description ?? "",
          slug: r.data.slug ?? "",
        });
        const theme = r.data.theme || {};
        setThemeForm({
          primary_color: theme.primary_color ?? "",
          background_color: theme.background_color ?? "",
          font: theme.font ?? "",
        });
      })
      .catch(() => router.push("/dashboard/pages"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPage();
  }, [id]);

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    api
      .patch(`/pages/manage/${id}/`, metaForm)
      .then((r) => setPage(r.data))
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  const handleSaveTheme = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const theme = {
      ...(page?.theme || {}),
      ...themeForm,
    };
    api
      .patch(`/pages/manage/${id}/`, { theme })
      .then((r) => setPage(r.data))
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  const handlePublish = () => {
    setSubmitting(true);
    api
      .post(`/pages/manage/${id}/publish/`)
      .then(() => fetchPage())
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  const sortedSections = [...(page?.sections || [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

  const moveSection = (idx: number, dir: "up" | "down") => {
    const arr = [...sortedSections];
    const targetIdx = dir === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= arr.length) return;
    [arr[idx], arr[targetIdx]] = [arr[targetIdx], arr[idx]];
    const order = arr.map((s, i) => ({ id: s.id, order: i }));
    api.post(`/pages/manage/${id}/sections/reorder/`, { order }).then(() => fetchPage());
  };

  const toggleSectionVisibility = (sec: PageSection) => {
    api
      .patch(`/pages/manage/${id}/sections/${sec.id}/`, {
        is_visible: !sec.is_visible,
      })
      .then(() => fetchPage());
  };

  const openAddSection = () => {
    setSectionEditId(null);
    setSectionForm({
      section_type: "HERO",
      title: "",
      subtitle: "",
      content: "{}",
    });
    setSectionDialogOpen(true);
  };

  const openEditSection = (sec: PageSection) => {
    setSectionEditId(sec.id);
    setSectionForm({
      section_type: sec.section_type,
      title: sec.title ?? "",
      subtitle: sec.subtitle ?? "",
      content: JSON.stringify(sec.content || {}, null, 2),
    });
    setSectionDialogOpen(true);
  };

  const handleSaveSection = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    let contentObj: Record<string, unknown> = {};
    try {
      contentObj = JSON.parse(sectionForm.content || "{}");
    } catch {
      contentObj = {};
    }
    const payload = {
      section_type: sectionForm.section_type,
      title: sectionForm.title,
      subtitle: sectionForm.subtitle,
      content: contentObj,
    };
    const promise = sectionEditId
      ? api.patch(`/pages/manage/${id}/sections/${sectionEditId}/`, payload)
      : api.post(`/pages/manage/${id}/sections/`, payload);
    promise
      .then(() => {
        setSectionDialogOpen(false);
        fetchPage();
      })
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  const openAddMember = () => {
    setMemberEditId(null);
    setMemberForm({
      name: "",
      role: "",
      bio: "",
      linkedin: "",
      order: (page?.team_members?.length ?? 0),
    });
    setMemberDialogOpen(true);
  };

  const openEditMember = (m: TeamMember) => {
    setMemberEditId(m.id);
    setMemberForm({
      name: m.name,
      role: m.role,
      bio: m.bio ?? "",
      linkedin: m.linkedin ?? "",
      order: m.order ?? 0,
    });
    setMemberDialogOpen(true);
  };

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = {
      ...memberForm,
      order: Number(memberForm.order) || 0,
    };
    const promise = memberEditId
      ? api.patch(`/pages/manage/${id}/team/${memberEditId}/`, payload)
      : api.post(`/pages/manage/${id}/team/`, payload);
    promise
      .then(() => {
        setMemberDialogOpen(false);
        fetchPage();
      })
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  const addNavbarLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!navbarLinkForm.label.trim() || !navbarLinkForm.href.trim()) return;
    const links = [...(page?.navbar_links || []), navbarLinkForm];
    api
      .patch(`/pages/manage/${id}/`, { navbar_links: links })
      .then((r) => {
        setPage(r.data);
        setNavbarLinkForm({ label: "", href: "" });
      });
  };

  const removeNavbarLink = (idx: number) => {
    const links = (page?.navbar_links || []).filter((_, i) => i !== idx);
    api.patch(`/pages/manage/${id}/`, { navbar_links: links }).then((r) => setPage(r.data));
  };

  const sortedMembers = [...(page?.team_members || [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!page) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/pages">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Edit: {page.startup_name}
          </h1>
          <p className="text-muted-foreground">{page.slug}</p>
        </div>
        {page.status !== "PUBLISHED" && (
          <Button onClick={handlePublish} disabled={submitting}>
            Publish
          </Button>
        )}
      </div>

      {/* Meta info */}
      <Card>
        <CardHeader>
          <CardTitle>Meta Info</CardTitle>
          <CardDescription>SEO and page identifiers</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveMeta} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Meta Title</label>
              <Input
                value={metaForm.meta_title}
                onChange={(e) =>
                  setMetaForm((f) => ({ ...f, meta_title: e.target.value }))
                }
                placeholder="Page title"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Meta Description</label>
              <Textarea
                value={metaForm.meta_description}
                onChange={(e) =>
                  setMetaForm((f) => ({
                    ...f,
                    meta_description: e.target.value,
                  }))
                }
                placeholder="Meta description for SEO"
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Slug</label>
              <Input
                value={metaForm.slug}
                onChange={(e) =>
                  setMetaForm((f) => ({ ...f, slug: e.target.value }))
                }
                placeholder="url-slug"
              />
            </div>
            <Button type="submit" disabled={submitting}>
              Save Meta
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Theme config */}
      <Card>
        <CardHeader>
          <CardTitle>Theme Config</CardTitle>
          <CardDescription>Colors and typography</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveTheme} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Primary Color</label>
                <Input
                  type="text"
                  value={themeForm.primary_color}
                  onChange={(e) =>
                    setThemeForm((f) => ({ ...f, primary_color: e.target.value }))
                  }
                  placeholder="#3B82F6"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Background Color</label>
                <Input
                  type="text"
                  value={themeForm.background_color}
                  onChange={(e) =>
                    setThemeForm((f) => ({
                      ...f,
                      background_color: e.target.value,
                    }))
                  }
                  placeholder="#ffffff"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Font</label>
                <Input
                  value={themeForm.font}
                  onChange={(e) =>
                    setThemeForm((f) => ({ ...f, font: e.target.value }))
                  }
                  placeholder="Inter"
                />
              </div>
            </div>
            <Button type="submit" disabled={submitting}>
              Save Theme
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Sections manager */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Sections</CardTitle>
            <CardDescription>
              Reorder, toggle visibility, edit sections
            </CardDescription>
          </div>
          <Button onClick={openAddSection}>
            <Plus className="h-4 w-4 mr-2" />
            Add Section
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {sortedSections.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">
                No sections yet. Add one to get started.
              </p>
            ) : (
              sortedSections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="flex items-center gap-4 p-3 rounded-lg border bg-muted/30"
                >
                  <div className="flex flex-col gap-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => moveSection(idx, "up")}
                      disabled={idx === 0}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => moveSection(idx, "down")}
                      disabled={idx === sortedSections.length - 1}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{sec.section_type}</Badge>
                      <span className="font-medium truncate">
                        {sec.title || "(No title)"}
                      </span>
                    </div>
                    {sec.subtitle && (
                      <p className="text-sm text-muted-foreground truncate">
                        {sec.subtitle}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => toggleSectionVisibility(sec)}
                    title={sec.is_visible ? "Hide" : "Show"}
                  >
                    {sec.is_visible ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4 opacity-50" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditSection(sec)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Team members */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Team Members</CardTitle>
            <CardDescription>Name, role, bio, order</CardDescription>
          </div>
          <Button onClick={openAddMember}>
            <Plus className="h-4 w-4 mr-2" />
            Add Member
          </Button>
        </CardHeader>
        <CardContent>
          {sortedMembers.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">
              No team members yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Bio</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedMembers.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{m.name}</TableCell>
                    <TableCell>{m.role}</TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {m.bio || "—"}
                    </TableCell>
                    <TableCell>{m.order}</TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditMember(m)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Navbar links */}
      <Card>
        <CardHeader>
          <CardTitle>Navbar Links</CardTitle>
          <CardDescription>Navigation items (label, href)</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={addNavbarLink} className="flex gap-2 mb-4">
            <Input
              placeholder="Label"
              value={navbarLinkForm.label}
              onChange={(e) =>
                setNavbarLinkForm((f) => ({ ...f, label: e.target.value }))
              }
            />
            <Input
              placeholder="Href (#about)"
              value={navbarLinkForm.href}
              onChange={(e) =>
                setNavbarLinkForm((f) => ({ ...f, href: e.target.value }))
              }
            />
            <Button type="submit">Add</Button>
          </form>
          <div className="space-y-2">
            {(page.navbar_links || []).map((link, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2 rounded border"
              >
                <span>
                  {link.label} → {link.href}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeNavbarLink(idx)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Add/Edit Section Dialog */}
      <Dialog
        open={sectionDialogOpen}
        onClose={() => setSectionDialogOpen(false)}
        title={sectionEditId ? "Edit Section" : "Add Section"}
        className="max-w-lg"
      >
        <form onSubmit={handleSaveSection} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Section Type</label>
            <Select
              value={sectionForm.section_type}
              onChange={(e) =>
                setSectionForm((f) => ({
                  ...f,
                  section_type: e.target.value,
                }))
              }
            >
              {SECTION_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Title</label>
            <Input
              value={sectionForm.title}
              onChange={(e) =>
                setSectionForm((f) => ({ ...f, title: e.target.value }))
              }
              placeholder="Section title"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Subtitle</label>
            <Input
              value={sectionForm.subtitle}
              onChange={(e) =>
                setSectionForm((f) => ({ ...f, subtitle: e.target.value }))
              }
              placeholder="Section subtitle"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Content (JSON)</label>
            <Textarea
              value={sectionForm.content}
              onChange={(e) =>
                setSectionForm((f) => ({ ...f, content: e.target.value }))
              }
              placeholder='{"key": "value"}'
              rows={6}
              className="font-mono text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSectionDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {sectionEditId ? "Save" : "Add Section"}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Add/Edit Team Member Dialog */}
      <Dialog
        open={memberDialogOpen}
        onClose={() => setMemberDialogOpen(false)}
        title={memberEditId ? "Edit Team Member" : "Add Team Member"}
      >
        <form onSubmit={handleSaveMember} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Name</label>
            <Input
              required
              value={memberForm.name}
              onChange={(e) =>
                setMemberForm((f) => ({ ...f, name: e.target.value }))
              }
              placeholder="Full name"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Role</label>
            <Input
              value={memberForm.role}
              onChange={(e) =>
                setMemberForm((f) => ({ ...f, role: e.target.value }))
              }
              placeholder="Job title"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Bio</label>
            <Textarea
              value={memberForm.bio}
              onChange={(e) =>
                setMemberForm((f) => ({ ...f, bio: e.target.value }))
              }
              placeholder="Short bio"
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">LinkedIn</label>
            <Input
              type="url"
              value={memberForm.linkedin}
              onChange={(e) =>
                setMemberForm((f) => ({ ...f, linkedin: e.target.value }))
              }
              placeholder="https://linkedin.com/in/..."
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Order</label>
            <Input
              type="number"
              min={0}
              value={memberForm.order}
              onChange={(e) =>
                setMemberForm((f) => ({
                  ...f,
                  order: parseInt(e.target.value) || 0,
                }))
              }
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setMemberDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {memberEditId ? "Save" : "Add Member"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
