"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import type { Feedback, FeedbackComment, FeatureUpdate, PaginatedResponse } from "@/types";
import { useAuth } from "@/stores/auth";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ThumbsUp, ChevronDown, ChevronUp } from "lucide-react";

const CATEGORY_OPTIONS = ["BUG", "FEATURE", "IMPROVEMENT", "OTHER"];
const PRIORITY_OPTIONS = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const STATUS_OPTIONS = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED", "WONT_FIX"];
const UPDATE_TYPE_OPTIONS = ["FEATURE", "IMPROVEMENT", "BUGFIX", "SECURITY"];

function getCategoryVariant(cat: string) {
  if (cat === "BUG") return "destructive";
  if (cat === "FEATURE") return "default";
  if (cat === "IMPROVEMENT") return "secondary";
  return "outline";
}

function getPriorityVariant(p: string) {
  if (p === "CRITICAL") return "destructive";
  if (p === "HIGH") return "warning";
  if (p === "MEDIUM") return "secondary";
  return "outline";
}

function getStatusVariant(s: string) {
  if (s === "RESOLVED" || s === "CLOSED") return "success";
  if (s === "IN_PROGRESS") return "secondary";
  if (s === "WONT_FIX") return "destructive";
  return "default";
}

export default function FeedbackPage() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("PLATFORM_ADMIN", "TENANT_ADMIN");

  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [featureUpdates, setFeatureUpdates] = useState<FeatureUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expandedFeedback, setExpandedFeedback] = useState<Feedback | null>(null);
  const [commentBody, setCommentBody] = useState<Record<string, string>>({});
  const [adminResponse, setAdminResponse] = useState<Record<string, string>>({});
  const [adminStatus, setAdminStatus] = useState<Record<string, string>>({});

  const [newFeedbackOpen, setNewFeedbackOpen] = useState(false);
  const [newFeedbackTitle, setNewFeedbackTitle] = useState("");
  const [newFeedbackDesc, setNewFeedbackDesc] = useState("");
  const [newFeedbackCategory, setNewFeedbackCategory] = useState("BUG");
  const [newFeedbackPriority, setNewFeedbackPriority] = useState("MEDIUM");

  const [newUpdateOpen, setNewUpdateOpen] = useState(false);
  const [newUpdateTitle, setNewUpdateTitle] = useState("");
  const [newUpdateDesc, setNewUpdateDesc] = useState("");
  const [newUpdateVersion, setNewUpdateVersion] = useState("");
  const [newUpdateType, setNewUpdateType] = useState("FEATURE");
  const [newUpdatePublished, setNewUpdatePublished] = useState(false);

  useEffect(() => {
    api
      .get<PaginatedResponse<Feedback>>("/feedback/feedback/")
      .then((r) => setFeedback(r.data.results))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api
      .get<PaginatedResponse<FeatureUpdate>>("/feedback/updates/")
      .then((r) => setFeatureUpdates(r.data.results))
      .catch(() => {});
  }, []);

  const refreshFeedback = () => {
    api.get<PaginatedResponse<Feedback>>("/feedback/feedback/").then((r) => setFeedback(r.data.results));
  };

  const refreshFeatureUpdates = () => {
    api.get<PaginatedResponse<FeatureUpdate>>("/feedback/updates/").then((r) => setFeatureUpdates(r.data.results));
  };

  const handleVote = async (id: string) => {
    try {
      await api.post(`/feedback/feedback/${id}/vote/`);
      refreshFeedback();
    } catch {
      // ignore
    }
  };

  const handleComment = async (id: string) => {
    const body = commentBody[id]?.trim();
    if (!body) return;
    try {
      await api.post(`/feedback/feedback/${id}/comments/`, { body });
      setCommentBody((p) => ({ ...p, [id]: "" }));
      refreshFeedback();
    } catch {
      // ignore
    }
  };

  const handleSubmitFeedback = async () => {
    if (!newFeedbackTitle.trim()) return;
    try {
      await api.post("/feedback/feedback/", {
        title: newFeedbackTitle,
        description: newFeedbackDesc,
        category: newFeedbackCategory,
        priority: newFeedbackPriority,
      });
      setNewFeedbackOpen(false);
      setNewFeedbackTitle("");
      setNewFeedbackDesc("");
      setNewFeedbackCategory("BUG");
      setNewFeedbackPriority("MEDIUM");
      refreshFeedback();
    } catch {
      // ignore
    }
  };

  const handleSaveAdminResponse = async (id: string) => {
    const resp = adminResponse[id];
    const status = adminStatus[id];
    try {
      const payload: Record<string, string> = {};
      if (resp !== undefined) payload.admin_response = resp;
      if (status !== undefined) payload.status = status;
      if (Object.keys(payload).length === 0) return;
      await api.patch(`/feedback/feedback/${id}/`, payload);
      refreshFeedback();
    } catch {
      // ignore
    }
  };

  const handleSubmitUpdate = async () => {
    if (!newUpdateTitle.trim() || !newUpdateVersion.trim()) return;
    try {
      await api.post("/feedback/updates/", {
        title: newUpdateTitle,
        description: newUpdateDesc,
        version: newUpdateVersion,
        update_type: newUpdateType,
        is_published: newUpdatePublished,
      });
      setNewUpdateOpen(false);
      setNewUpdateTitle("");
      setNewUpdateDesc("");
      setNewUpdateVersion("");
      setNewUpdateType("FEATURE");
      setNewUpdatePublished(false);
      refreshFeatureUpdates();
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Feedback Board</h1>
        <p className="text-muted-foreground">Share feedback and track feature updates</p>
      </div>

      <Tabs defaultValue="feedback">
        <TabsList>
          <TabsTrigger value="feedback">Feedback</TabsTrigger>
          <TabsTrigger value="updates">Feature Updates</TabsTrigger>
        </TabsList>

        <TabsContent value="feedback" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setNewFeedbackOpen(true)}>New Feedback</Button>
          </div>

          <div className="space-y-4">
            {feedback.map((fb) => (
              <Card key={fb.id} className="overflow-hidden">
                <div
                  className="cursor-pointer"
                  onClick={() => setExpandedId(expandedId === fb.id ? null : fb.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && setExpandedId(expandedId === fb.id ? null : fb.id)}
                >
                  <CardHeader className="flex flex-row items-start justify-between space-y-0 gap-4">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base truncate">{fb.title}</CardTitle>
                      <CardDescription className="line-clamp-1 mt-1">{fb.description}</CardDescription>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <Badge variant={getCategoryVariant(fb.category)}>{fb.category}</Badge>
                        <Badge variant={getPriorityVariant(fb.priority)}>{fb.priority}</Badge>
                        <Badge variant={getStatusVariant(fb.status)}>{fb.status}</Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant={fb.has_voted ? "default" : "outline"}
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleVote(fb.id);
                        }}
                      >
                        <ThumbsUp className="h-4 w-4 mr-1" />
                        {fb.votes_count}
                      </Button>
                      <span className="text-sm text-muted-foreground">
                        {fb.user_name} · {formatDate(fb.created_at)}
                      </span>
                      {expandedId === fb.id ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                    </div>
                  </CardHeader>
                </div>

                {expandedId === fb.id && (
                  <CardContent className="pt-0 border-t">
                    {(() => {
                      const f = expandedFeedback?.id === fb.id ? expandedFeedback : fb;
                      return f.admin_response && (
                        <div className="mb-4 p-3 rounded-md bg-muted">
                          <p className="text-sm font-medium mb-1">Admin response</p>
                          <p className="text-sm text-muted-foreground">{f.admin_response}</p>
                        </div>
                      );
                    })()}

                    {isAdmin && (
                      <div className="mb-4 space-y-2">
                        <Textarea
                          placeholder="Admin response..."
                          value={adminResponse[fb.id] ?? (expandedFeedback?.id === fb.id ? expandedFeedback : fb).admin_response}
                          onChange={(e) => setAdminResponse((p) => ({ ...p, [fb.id]: e.target.value }))}
                        />
                        <Select
                          value={adminStatus[fb.id] ?? (expandedFeedback?.id === fb.id ? expandedFeedback : fb).status}
                          onChange={(e) => setAdminStatus((p) => ({ ...p, [fb.id]: e.target.value }))}
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </Select>
                        <Button size="sm" onClick={() => handleSaveAdminResponse(fb.id)}>Save</Button>
                      </div>
                    )}

                    <div className="space-y-2">
                      <p className="text-sm font-medium">Comments</p>
                      {((expandedFeedback?.id === fb.id ? expandedFeedback.comments : fb.comments) || []).map((c: FeedbackComment) => (
                        <div key={c.id} className="flex gap-2 text-sm">
                          <span className="font-medium">{c.user_name}</span>
                          {c.is_admin_reply && <Badge variant="secondary">Admin</Badge>}
                          <span className="text-muted-foreground">· {formatDate(c.created_at)}</span>
                          <p className="flex-1">{c.body}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 flex gap-2">
                      <Textarea
                        placeholder="Add a comment..."
                        value={commentBody[fb.id] ?? ""}
                        onChange={(e) => setCommentBody((p) => ({ ...p, [fb.id]: e.target.value }))}
                        className="flex-1"
                      />
                      <Button onClick={() => handleComment(fb.id)}>Send</Button>
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
            {feedback.length === 0 && (
              <p className="text-muted-foreground text-center py-8">No feedback yet. Be the first to share!</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="updates" className="space-y-4">
          {isAdmin && (
            <div className="flex justify-end">
              <Button onClick={() => setNewUpdateOpen(true)}>New Update</Button>
            </div>
          )}

          <div className="space-y-4">
            {featureUpdates.filter((u) => u.is_published).map((u) => (
              <Card key={u.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle className="text-base">{u.title}</CardTitle>
                      <CardDescription>{u.description}</CardDescription>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <Badge variant="secondary">{u.update_type}</Badge>
                        <Badge variant="outline">v{u.version}</Badge>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground shrink-0">
                      {u.author_name}
                      {u.published_at && (
                        <> · {formatDate(u.published_at)}</>
                      )}
                    </div>
                  </div>
                </CardHeader>
              </Card>
            ))}
            {featureUpdates.filter((u) => u.is_published).length === 0 && (
              <p className="text-muted-foreground text-center py-8">No feature updates yet.</p>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={newFeedbackOpen} onClose={() => setNewFeedbackOpen(false)} title="New Feedback">
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Title</label>
            <Input
              value={newFeedbackTitle}
              onChange={(e) => setNewFeedbackTitle(e.target.value)}
              placeholder="Feedback title"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Description</label>
            <Textarea
              value={newFeedbackDesc}
              onChange={(e) => setNewFeedbackDesc(e.target.value)}
              placeholder="Describe your feedback..."
            />
          </div>
          <div>
            <label className="text-sm font-medium">Category</label>
            <Select value={newFeedbackCategory} onChange={(e) => setNewFeedbackCategory(e.target.value)}>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium">Priority</label>
            <Select value={newFeedbackPriority} onChange={(e) => setNewFeedbackPriority(e.target.value)}>
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </Select>
          </div>
          <Button onClick={handleSubmitFeedback} className="w-full">Submit</Button>
        </div>
      </Dialog>

      <Dialog open={newUpdateOpen} onClose={() => setNewUpdateOpen(false)} title="New Feature Update">
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Title</label>
            <Input value={newUpdateTitle} onChange={(e) => setNewUpdateTitle(e.target.value)} placeholder="Update title" />
          </div>
          <div>
            <label className="text-sm font-medium">Description</label>
            <Textarea value={newUpdateDesc} onChange={(e) => setNewUpdateDesc(e.target.value)} placeholder="What's new..." />
          </div>
          <div>
            <label className="text-sm font-medium">Version</label>
            <Input value={newUpdateVersion} onChange={(e) => setNewUpdateVersion(e.target.value)} placeholder="e.g. 1.2.0" />
          </div>
          <div>
            <label className="text-sm font-medium">Type</label>
            <Select value={newUpdateType} onChange={(e) => setNewUpdateType(e.target.value)}>
              {UPDATE_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_published"
              checked={newUpdatePublished}
              onChange={(e) => setNewUpdatePublished(e.target.checked)}
            />
            <label htmlFor="is_published" className="text-sm">Publish immediately</label>
          </div>
          <Button onClick={handleSubmitUpdate} className="w-full">Create Update</Button>
        </div>
      </Dialog>
    </div>
  );
}
