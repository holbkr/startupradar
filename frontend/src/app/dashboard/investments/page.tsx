"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import type { PaginatedResponse, InvestmentOpportunity, Fund, Investment, Startup } from "@/types";
import { formatDate, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Plus } from "lucide-react";

const ROUND_TYPE_OPTIONS = [
  { value: "Pre-Seed", label: "Pre-Seed" },
  { value: "Seed", label: "Seed" },
  { value: "Series A", label: "Series A" },
  { value: "Series B", label: "Series B" },
  { value: "Series C", label: "Series C" },
  { value: "Bridge", label: "Bridge" },
  { value: "Other", label: "Other" },
];

const FUND_TYPE_OPTIONS = [
  { value: "VC", label: "Venture Capital" },
  { value: "ANGEL", label: "Angel Fund" },
  { value: "PE", label: "Private Equity" },
  { value: "GOVERNMENT", label: "Government Fund" },
  { value: "CORPORATE", label: "Corporate Venture" },
];

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-") || `fund-${Date.now().toString(36)}`;
}

function getStatusBadgeVariant(status: string): "default" | "secondary" | "destructive" | "success" | "warning" {
  switch (status) {
    case "OPEN":
    case "PLEDGED":
      return "success";
    case "CLOSED":
    case "COMPLETED":
      return "secondary";
    case "REJECTED":
    case "CANCELLED":
      return "destructive";
    case "UNDER_REVIEW":
    case "DUE_DILIGENCE":
    case "NEGOTIATION":
      return "warning";
    default:
      return "default";
  }
}

export default function InvestmentsPage() {
  const [opportunities, setOpportunities] = useState<InvestmentOpportunity[]>([]);
  const [funds, setFunds] = useState<Fund[]>([]);
  const [deals, setDeals] = useState<Investment[]>([]);
  const [startups, setStartups] = useState<Startup[]>([]);
  const [loading, setLoading] = useState({ opportunities: true, funds: true, deals: true });
  const [opportunityDialogOpen, setOpportunityDialogOpen] = useState(false);
  const [fundDialogOpen, setFundDialogOpen] = useState(false);
  const [dealDialogOpen, setDealDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [opportunityForm, setOpportunityForm] = useState({
    title: "",
    description: "",
    amount_requested: 0,
    equity_offered: 0,
    round_type: "Seed",
    closing_date: "",
    startup: "",
  });
  const [fundForm, setFundForm] = useState({
    name: "",
    fund_type: "VC" as Fund["fund_type"],
    description: "",
    total_capital: 0,
    focus_industries: "",
    min_investment: "",
    max_investment: "",
    website: "",
  });
  const [dealForm, setDealForm] = useState({
    fund: "",
    startup: "",
    opportunity: "",
    amount: 0,
    equity_percentage: 0,
    round_type: "Seed",
    investment_date: new Date().toISOString().slice(0, 10),
  });

  const fetchOpportunities = () => {
    setLoading((l) => ({ ...l, opportunities: true }));
    api
      .get<PaginatedResponse<InvestmentOpportunity>>("/investments/opportunities/")
      .then((r) => setOpportunities(r.data.results))
      .catch(() => setOpportunities([]))
      .finally(() => setLoading((l) => ({ ...l, opportunities: false })));
  };

  const fetchFunds = () => {
    setLoading((l) => ({ ...l, funds: true }));
    api
      .get<PaginatedResponse<Fund>>("/investments/funds/")
      .then((r) => setFunds(r.data.results))
      .catch(() => setFunds([]))
      .finally(() => setLoading((l) => ({ ...l, funds: false })));
  };

  const fetchDeals = () => {
    setLoading((l) => ({ ...l, deals: true }));
    api
      .get<PaginatedResponse<Investment>>("/investments/investments/")
      .then((r) => setDeals(r.data.results))
      .catch(() => setDeals([]))
      .finally(() => setLoading((l) => ({ ...l, deals: false })));
  };

  const fetchStartups = () => {
    api.get<PaginatedResponse<Startup>>("/startups/", { params: { limit: 100 } }).then((r) => setStartups(r.data.results || []));
  };

  useEffect(() => {
    fetchOpportunities();
    fetchFunds();
    fetchDeals();
    fetchStartups();
  }, []);

  const handleCreateOpportunity = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    api
      .post("/investments/opportunities/", {
        ...opportunityForm,
        amount_requested: Number(opportunityForm.amount_requested) || 0,
        equity_offered: Number(opportunityForm.equity_offered) || 0,
        closing_date: opportunityForm.closing_date || null,
      })
      .then(() => {
        setOpportunityDialogOpen(false);
        setOpportunityForm({ title: "", description: "", amount_requested: 0, equity_offered: 0, round_type: "Seed", closing_date: "", startup: "" });
        fetchOpportunities();
      })
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  const handleCreateFund = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const focusArr = fundForm.focus_industries
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    api
      .post("/investments/funds/", {
        ...fundForm,
        slug: slugify(fundForm.name),
        total_capital: Number(fundForm.total_capital) || 0,
        available_capital: Number(fundForm.total_capital) || 0,
        focus_industries: focusArr,
        min_investment: fundForm.min_investment ? Number(fundForm.min_investment) : null,
        max_investment: fundForm.max_investment ? Number(fundForm.max_investment) : null,
      })
      .then(() => {
        setFundDialogOpen(false);
        setFundForm({
          name: "",
          fund_type: "VC",
          description: "",
          total_capital: 0,
          focus_industries: "",
          min_investment: "",
          max_investment: "",
          website: "",
        });
        fetchFunds();
      })
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  const handleCreateDeal = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    api
      .post("/investments/investments/", {
        ...dealForm,
        fund: dealForm.fund || undefined,
        startup: dealForm.startup || undefined,
        opportunity: dealForm.opportunity || undefined,
        amount: Number(dealForm.amount) || 0,
        equity_percentage: Number(dealForm.equity_percentage) || 0,
      })
      .then(() => {
        setDealDialogOpen(false);
        setDealForm({
          fund: "",
          startup: "",
          opportunity: "",
          amount: 0,
          equity_percentage: 0,
          round_type: "Seed",
          investment_date: new Date().toISOString().slice(0, 10),
        });
        fetchDeals();
        fetchOpportunities();
      })
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Investments</h1>
          <p className="text-muted-foreground">Manage opportunities, funds, and deals</p>
        </div>
      </div>

      <Tabs defaultValue="opportunities">
        <TabsList>
          <TabsTrigger value="opportunities">Opportunities</TabsTrigger>
          <TabsTrigger value="funds">Funds</TabsTrigger>
          <TabsTrigger value="deals">Deals</TabsTrigger>
        </TabsList>

        <TabsContent value="opportunities" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Investment Opportunities</CardTitle>
                <CardDescription>Startups seeking investment</CardDescription>
              </div>
              <Button onClick={() => setOpportunityDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                New
              </Button>
            </CardHeader>
            <CardContent>
              {loading.opportunities ? (
                <div className="flex justify-center py-16">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Startup</TableHead>
                      <TableHead>Amount Requested</TableHead>
                      <TableHead>Equity Offered</TableHead>
                      <TableHead>Round Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Closing Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {opportunities.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                          No opportunities found
                        </TableCell>
                      </TableRow>
                    ) : (
                      opportunities.map((o) => (
                        <TableRow key={o.id}>
                          <TableCell className="font-medium">{o.title}</TableCell>
                          <TableCell>{o.startup_name}</TableCell>
                          <TableCell>{formatCurrency(o.amount_requested)}</TableCell>
                          <TableCell>{o.equity_offered}%</TableCell>
                          <TableCell>{o.round_type}</TableCell>
                          <TableCell>
                            <Badge variant={getStatusBadgeVariant(o.status)}>{o.status.replace(/_/g, " ")}</Badge>
                          </TableCell>
                          <TableCell>{o.closing_date ? formatDate(o.closing_date) : "—"}</TableCell>
                          <TableCell>
                            <Button variant="link" size="sm" asChild>
                              <Link href={`/dashboard/investments/${o.id}`}>View</Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="funds" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Funds</CardTitle>
                <CardDescription>Investment funds and their capital</CardDescription>
              </div>
              <Button onClick={() => setFundDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                New
              </Button>
            </CardHeader>
            <CardContent>
              {loading.funds ? (
                <div className="flex justify-center py-16">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {funds.length === 0 ? (
                    <p className="col-span-full text-center py-8 text-muted-foreground">No funds found</p>
                  ) : (
                    funds.map((f) => (
                      <Card key={f.id}>
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-lg">{f.name}</CardTitle>
                            <Badge variant="secondary">{f.fund_type}</Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <p className="text-sm text-muted-foreground">
                            <span className="font-medium text-foreground">Total Capital:</span> {formatCurrency(f.total_capital)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            <span className="font-medium text-foreground">Available:</span> {formatCurrency(f.available_capital)}
                          </p>
                          {f.focus_industries?.length ? (
                            <p className="text-sm text-muted-foreground">
                              <span className="font-medium text-foreground">Focus:</span> {Array.isArray(f.focus_industries) ? f.focus_industries.join(", ") : String(f.focus_industries)}
                            </p>
                          ) : null}
                          <div className="pt-2">
                            <Badge variant={f.is_active ? "success" : "secondary"}>{f.is_active ? "Active" : "Inactive"}</Badge>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="deals" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Deals</CardTitle>
                <CardDescription>Investment transactions</CardDescription>
              </div>
              <Button onClick={() => setDealDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                New
              </Button>
            </CardHeader>
            <CardContent>
              {loading.deals ? (
                <div className="flex justify-center py-16">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fund</TableHead>
                      <TableHead>Startup</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Equity %</TableHead>
                      <TableHead>Round Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Investment Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deals.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          No deals found
                        </TableCell>
                      </TableRow>
                    ) : (
                      deals.map((d) => (
                        <TableRow key={d.id}>
                          <TableCell className="font-medium">{d.fund_name}</TableCell>
                          <TableCell>{d.startup_name}</TableCell>
                          <TableCell>{formatCurrency(d.amount)}</TableCell>
                          <TableCell>{d.equity_percentage}%</TableCell>
                          <TableCell>{d.round_type}</TableCell>
                          <TableCell>
                            <Badge variant={getStatusBadgeVariant(d.status)}>{d.status}</Badge>
                          </TableCell>
                          <TableCell>{formatDate(d.investment_date)}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={opportunityDialogOpen} onClose={() => setOpportunityDialogOpen(false)} title="New Opportunity">
        <form onSubmit={handleCreateOpportunity} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Startup</label>
            <Select
              required
              value={opportunityForm.startup}
              onChange={(e) => setOpportunityForm((f) => ({ ...f, startup: e.target.value }))}
            >
              <option value="">Select startup</option>
              {startups.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Title</label>
            <Input
              required
              value={opportunityForm.title}
              onChange={(e) => setOpportunityForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Opportunity title"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <Textarea
              required
              value={opportunityForm.description}
              onChange={(e) => setOpportunityForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Brief description"
              rows={3}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Amount Requested</label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={opportunityForm.amount_requested || ""}
                onChange={(e) => setOpportunityForm((f) => ({ ...f, amount_requested: parseFloat(e.target.value) || 0 }))}
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Equity Offered (%)</label>
              <Input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={opportunityForm.equity_offered || ""}
                onChange={(e) => setOpportunityForm((f) => ({ ...f, equity_offered: parseFloat(e.target.value) || 0 }))}
                placeholder="0"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Round Type</label>
            <Select
              value={opportunityForm.round_type}
              onChange={(e) => setOpportunityForm((f) => ({ ...f, round_type: e.target.value }))}
            >
              {ROUND_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Closing Date</label>
            <Input
              type="date"
              value={opportunityForm.closing_date}
              onChange={(e) => setOpportunityForm((f) => ({ ...f, closing_date: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpportunityDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Opportunity"}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={fundDialogOpen} onClose={() => setFundDialogOpen(false)} title="New Fund">
        <form onSubmit={handleCreateFund} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Name</label>
            <Input
              required
              value={fundForm.name}
              onChange={(e) => setFundForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Fund name"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Fund Type</label>
            <Select
              value={fundForm.fund_type}
              onChange={(e) => setFundForm((f) => ({ ...f, fund_type: e.target.value as Fund["fund_type"] }))}
            >
              {FUND_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <Textarea
              value={fundForm.description}
              onChange={(e) => setFundForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Fund description"
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Total Capital</label>
            <Input
              type="number"
              min={0}
              step="0.01"
              required
              value={fundForm.total_capital || ""}
              onChange={(e) => setFundForm((f) => ({ ...f, total_capital: parseFloat(e.target.value) || 0 }))}
              placeholder="0"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Focus Industries (comma-separated)</label>
            <Input
              value={fundForm.focus_industries}
              onChange={(e) => setFundForm((f) => ({ ...f, focus_industries: e.target.value }))}
              placeholder="FinTech, HealthTech, AI"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Min Investment</label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={fundForm.min_investment}
                onChange={(e) => setFundForm((f) => ({ ...f, min_investment: e.target.value }))}
                placeholder="Optional"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Max Investment</label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={fundForm.max_investment}
                onChange={(e) => setFundForm((f) => ({ ...f, max_investment: e.target.value }))}
                placeholder="Optional"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Website</label>
            <Input
              type="url"
              value={fundForm.website}
              onChange={(e) => setFundForm((f) => ({ ...f, website: e.target.value }))}
              placeholder="https://example.com"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setFundDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Fund"}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={dealDialogOpen} onClose={() => setDealDialogOpen(false)} title="New Deal">
        <form onSubmit={handleCreateDeal} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Fund</label>
            <Select
              required
              value={dealForm.fund}
              onChange={(e) => setDealForm((f) => ({ ...f, fund: e.target.value }))}
            >
              <option value="">Select fund</option>
              {funds.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Startup</label>
            <Select
              required
              value={dealForm.startup}
              onChange={(e) => setDealForm((f) => ({ ...f, startup: e.target.value }))}
            >
              <option value="">Select startup</option>
              {startups.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Opportunity (optional)</label>
            <Select
              value={dealForm.opportunity}
              onChange={(e) => setDealForm((f) => ({ ...f, opportunity: e.target.value }))}
            >
              <option value="">None</option>
              {opportunities.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title} – {o.startup_name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Amount</label>
              <Input
                type="number"
                min={0}
                step="0.01"
                required
                value={dealForm.amount || ""}
                onChange={(e) => setDealForm((f) => ({ ...f, amount: parseFloat(e.target.value) || 0 }))}
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Equity (%)</label>
              <Input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={dealForm.equity_percentage || ""}
                onChange={(e) => setDealForm((f) => ({ ...f, equity_percentage: parseFloat(e.target.value) || 0 }))}
                placeholder="0"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Round Type</label>
              <Select
                value={dealForm.round_type}
                onChange={(e) => setDealForm((f) => ({ ...f, round_type: e.target.value }))}
              >
                {ROUND_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Investment Date</label>
              <Input
                type="date"
                required
                value={dealForm.investment_date}
                onChange={(e) => setDealForm((f) => ({ ...f, investment_date: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDealDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Deal"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
