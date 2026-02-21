"use client";
import { useEffect, useState } from "react";
import api from "@/lib/api";
import type { DashboardData } from "@/types";
import { useAuth } from "@/stores/auth";
import { StatsCard } from "@/components/dashboard/stats-card";
import { ChartCard } from "@/components/dashboard/chart-card";
import { Rocket, Building2, GraduationCap, TrendingUp, DollarSign, Users } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid, Legend } from "recharts";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6"];

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    api.get<DashboardData>("/analytics/dashboard/")
      .then((r) => setData(r.data))
      .catch(() => {});
  }, []);

  if (!data) return (
    <div className="flex justify-center py-20">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back, {user?.first_name}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatsCard title="Total Startups" value={data.ecosystem.total_startups} icon={Rocket} subtitle={`${data.ecosystem.verified_startups} verified`} trend="up" />
        <StatsCard title="Companies" value={data.ecosystem.total_companies} icon={Building2} subtitle={`${data.ecosystem.verified_companies} verified`} />
        <StatsCard title="Active Programs" value={data.ecosystem.active_programs} icon={GraduationCap} />
        <StatsCard title="Active Funds" value={data.ecosystem.total_funds} icon={DollarSign} />
        <StatsCard title="Total Invested" value={`${(data.investments.total_invested / 1_000_000).toFixed(1)}M`} icon={TrendingUp} trend="up" />
        <StatsCard title="New Startups (30d)" value={data.startups.new_startups_last_30_days} icon={Users} trend="up" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Startups by Stage">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.startups.stage_distribution}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="stage" tick={{ fontSize: 12 }} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Industry Distribution">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={data.startups.industry_distribution} dataKey="count" nameKey="industry" cx="50%" cy="50%" outerRadius={100} label>
                {data.startups.industry_distribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Investments by Round">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.investments.investments_by_round}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="round_type" tick={{ fontSize: 12 }} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="total" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Applications by Status">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={data.programs.applications_by_status} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={100} label>
                {data.programs.applications_by_status.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
