"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import type { InvestmentOpportunity, Investment } from "@/types";
import { formatDate, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft } from "lucide-react";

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

export default function InvestmentDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [opportunity, setOpportunity] = useState<InvestmentOpportunity | null>(null);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setNotFound(false);
    api
      .get<InvestmentOpportunity>(`/investments/opportunities/${id}/`)
      .then((r) => {
        setOpportunity(r.data);
        return api.get<{ results: Investment[] }>("/investments/investments/", {
          params: { limit: 100 },
        });
      })
      .then((r) => {
        const all = r.data.results || [];
        setInvestments(all.filter((inv) => inv.opportunity === id));
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (notFound || !opportunity) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" asChild>
          <Link href="/dashboard/investments">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Investments
          </Link>
        </Button>
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Opportunity not found
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" asChild>
        <Link href="/dashboard/investments">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Investments
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <CardTitle>{opportunity.title}</CardTitle>
              <CardDescription>{opportunity.startup_name}</CardDescription>
            </div>
            <Badge variant={getStatusBadgeVariant(opportunity.status)}>
              {opportunity.status.replace(/_/g, " ")}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {opportunity.description && (
            <p className="text-sm text-muted-foreground">{opportunity.description}</p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Amount Requested</p>
              <p className="text-lg font-semibold">{formatCurrency(opportunity.amount_requested)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Equity Offered</p>
              <p className="text-lg font-semibold">{opportunity.equity_offered}%</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Valuation</p>
              <p className="text-lg font-semibold">
                {opportunity.valuation != null ? formatCurrency(opportunity.valuation) : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Round Type</p>
              <p className="text-lg font-semibold">{opportunity.round_type || "—"}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Closing Date</p>
              <p className="text-lg font-semibold">
                {opportunity.closing_date ? formatDate(opportunity.closing_date) : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Investments Count</p>
              <p className="text-lg font-semibold">{opportunity.investments_count ?? 0}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Invested</p>
              <p className="text-lg font-semibold">{formatCurrency(opportunity.total_invested ?? 0)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Investments in this Opportunity</CardTitle>
          <CardDescription>List of investments linked to this opportunity</CardDescription>
        </CardHeader>
        <CardContent>
          {investments.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">No investments yet</p>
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
                {investments.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-medium">{inv.fund_name}</TableCell>
                    <TableCell>{inv.startup_name}</TableCell>
                    <TableCell>{formatCurrency(inv.amount)}</TableCell>
                    <TableCell>{inv.equity_percentage}%</TableCell>
                    <TableCell>{inv.round_type}</TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(inv.status)}>{inv.status}</Badge>
                    </TableCell>
                    <TableCell>{formatDate(inv.investment_date)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
