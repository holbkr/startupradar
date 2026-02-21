"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import type { KPI, PaginatedResponse } from "@/types";
import { useAuth } from "@/stores/auth";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import { Plus } from "lucide-react";

const KPI_CATEGORIES = ["ECOSYSTEM", "STARTUP", "INVESTMENT", "PROGRAM", "COMPANY"] as const;
const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export default function AnalyticsPage() {
  useAuth();
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "ECOSYSTEM" as (typeof KPI_CATEGORIES)[number],
    target_value: 0,
    current_value: 0,
    unit: "",
    period_start: "",
    period_end: "",
  });

  const fetchKpis = () => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (categoryFilter) params.category = categoryFilter;
    api
      .get<PaginatedResponse<KPI>>("/analytics/kpis/", { params })
      .then((r) => setKpis(r.data.results))
      .catch(() => setKpis([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchKpis();
  }, [categoryFilter]);

  const handleSubmit = () => {
    setSubmitting(true);
    api
      .post("/analytics/kpis/", {
        ...form,
        target_value: Number(form.target_value),
        current_value: Number(form.current_value),
      })
      .then(() => {
        setDialogOpen(false);
        setForm({
          name: "",
          description: "",
          category: "ECOSYSTEM",
          target_value: 0,
          current_value: 0,
          unit: "",
          period_start: "",
          period_end: "",
        });
        fetchKpis();
      })
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  const filteredKpis = categoryFilter
    ? kpis.filter((k) => k.category === categoryFilter)
    : kpis;

  const chartData = filteredKpis.reduce(
    (acc, kpi) => {
      const existing = acc.find((c) => c.category === kpi.category);
      if (existing) {
        existing.current_value += kpi.current_value;
        existing.target_value += kpi.target_value;
      } else {
        acc.push({
          category: kpi.category,
          current_value: kpi.current_value,
          target_value: kpi.target_value,
        });
      }
      return acc;
    },
    [] as { category: string; current_value: number; target_value: number }[]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">KPI Dashboard</h1>
          <p className="text-muted-foreground">Track and manage key performance indicators</p>
        </div>
        <div className="flex gap-2">
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-44"
          >
            <option value="">All categories</option>
            {KPI_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New KPI
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredKpis.map((kpi) => (
              <Card key={kpi.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{kpi.name}</CardTitle>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {kpi.description}
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold">{kpi.current_value}</span>
                    <span className="text-muted-foreground">/ {kpi.target_value}</span>
                    <span className="text-sm text-muted-foreground">{kpi.unit}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>Progress</span>
                      <span>{kpi.achievement_rate.toFixed(1)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, kpi.achievement_rate)}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{formatDate(kpi.period_start)} — {formatDate(kpi.period_end)}</span>
                    <span>{kpi.category}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {chartData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>KPIs by Category</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      layout="vertical"
                      margin={{ left: 80, right: 30 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis
                        dataKey="category"
                        type="category"
                        width={80}
                        tick={{ fontSize: 12 }}
                      />
                      <Tooltip />
                      <Legend />
                      <Bar
                        dataKey="current_value"
                        fill={COLORS[0]}
                        name="Current Value"
                        radius={[0, 4, 4, 0]}
                      />
                      <Bar
                        dataKey="target_value"
                        fill={COLORS[1]}
                        name="Target Value"
                        radius={[0, 4, 4, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {!loading && filteredKpis.length === 0 && (
        <p className="text-center py-8 text-muted-foreground">No KPIs found.</p>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="New KPI">
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Name</label>
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="KPI name"
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Description</label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="KPI description"
              rows={3}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Category</label>
            <Select
              value={form.category}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  category: e.target.value as (typeof KPI_CATEGORIES)[number],
                }))
              }
            >
              {KPI_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Target Value</label>
              <Input
                type="number"
                min={0}
                value={form.target_value || ""}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    target_value: parseFloat(e.target.value) || 0,
                  }))
                }
                placeholder="100"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Current Value</label>
              <Input
                type="number"
                min={0}
                value={form.current_value || ""}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    current_value: parseFloat(e.target.value) || 0,
                  }))
                }
                placeholder="75"
              />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Unit</label>
            <Input
              value={form.unit}
              onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
              placeholder="e.g. count, %, USD"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Period Start</label>
              <Input
                type="date"
                value={form.period_start}
                onChange={(e) =>
                  setForm((f) => ({ ...f, period_start: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Period End</label>
              <Input
                type="date"
                value={form.period_end}
                onChange={(e) =>
                  setForm((f) => ({ ...f, period_end: e.target.value }))
                }
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? "Creating..." : "Create KPI"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
