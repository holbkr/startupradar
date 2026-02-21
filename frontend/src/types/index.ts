export type UserRole = "PLATFORM_ADMIN" | "TENANT_ADMIN" | "STARTUP_OWNER" | "INVESTOR" | "REVIEWER" | "VIEWER";

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  role: UserRole;
  tenant: string | null;
  tenant_name: string | null;
  is_active: boolean;
  is_mfa_enabled: boolean;
  created_at: string;
  last_login?: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  type: "GOVERNMENT" | "STARTUP" | "COMPANY" | "FUND" | "ACCELERATOR";
  domain?: string;
  logo?: string;
  is_active: boolean;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Startup {
  id: string;
  name: string;
  slug: string;
  description: string;
  stage: "IDEA" | "MVP" | "SEED" | "EARLY" | "GROWTH" | "SCALE" | "MATURE";
  industry: string;
  website: string;
  logo?: string;
  founded_date?: string;
  founder: string;
  founder_name: string;
  team_size: number;
  pitch_deck?: string;
  city: string;
  country: string;
  is_verified: boolean;
  tags: string[];
  tenant: string;
  stage_history: StageHistory[];
  recent_metrics: StartupMetric[];
  created_at: string;
  updated_at: string;
}

export interface StageHistory {
  id: string;
  from_stage: string;
  to_stage: string;
  changed_by: string;
  changed_by_name: string;
  notes: string;
  created_at: string;
}

export interface StartupMetric {
  id: string;
  metric_type: string;
  custom_name: string;
  value: number;
  date: string;
  created_at: string;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  tin: string;
  company_type: "RESIDENT" | "NON_RESIDENT";
  size: string;
  description: string;
  industry: string;
  website: string;
  logo?: string;
  address: string;
  city: string;
  country: string;
  contact_email: string;
  contact_phone: string;
  employee_count: number;
  annual_revenue: number | null;
  founded_year: number | null;
  registration_number: string;
  is_verified: boolean;
  verified_at?: string;
  verified_by_name?: string;
  services: string[];
  certifications: string[];
  documents: CompanyDocument[];
  tenant: string;
  created_at: string;
  updated_at: string;
}

export interface CompanyDocument {
  id: string;
  document_type: string;
  title: string;
  file: string;
  uploaded_by: string;
  uploaded_at: string;
}

export interface Program {
  id: string;
  name: string;
  slug: string;
  program_type: "INCUBATION" | "ACCELERATION" | "MENTORSHIP" | "GRANT";
  description: string;
  eligibility_criteria: string;
  benefits: string[];
  start_date: string;
  end_date: string;
  application_deadline: string;
  max_participants: number;
  status: "DRAFT" | "OPEN" | "CLOSED" | "IN_PROGRESS" | "COMPLETED";
  cover_image?: string;
  tenant: string;
  accepted_count: number;
  total_applications: number;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  program: string;
  program_name: string;
  startup: string;
  startup_name: string;
  applicant: string;
  applicant_name: string;
  status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "ACCEPTED" | "REJECTED" | "WAITLISTED" | "WITHDRAWN";
  motivation: string;
  additional_info: Record<string, unknown>;
  reviewed_by?: string;
  review_notes: string;
  reviewed_at?: string;
  submitted_at?: string;
  documents: { id: string; title: string; file: string; uploaded_at: string }[];
  created_at: string;
  updated_at: string;
}

export interface Fund {
  id: string;
  name: string;
  slug: string;
  fund_type: "VC" | "ANGEL" | "PE" | "GOVERNMENT" | "CORPORATE";
  description: string;
  total_capital: number;
  available_capital: number;
  invested_capital: number;
  focus_industries: string[];
  focus_stages: string[];
  min_investment?: number;
  max_investment?: number;
  website: string;
  logo?: string;
  manager: string;
  manager_name: string;
  is_active: boolean;
  tenant: string;
  created_at: string;
  updated_at: string;
}

export interface InvestmentOpportunity {
  id: string;
  startup: string;
  startup_name: string;
  title: string;
  description: string;
  amount_requested: number;
  equity_offered: number;
  valuation?: number;
  round_type: string;
  status: "OPEN" | "UNDER_REVIEW" | "DUE_DILIGENCE" | "NEGOTIATION" | "CLOSED" | "REJECTED";
  pitch_deck?: string;
  closing_date?: string;
  investments_count: number;
  total_invested: number;
  created_at: string;
  updated_at: string;
}

export interface Investment {
  id: string;
  fund: string;
  fund_name: string;
  opportunity?: string;
  startup: string;
  startup_name: string;
  amount: number;
  equity_percentage: number;
  round_type: string;
  status: "PLEDGED" | "COMPLETED" | "CANCELLED";
  investment_date: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface KPI {
  id: string;
  name: string;
  description: string;
  category: "ECOSYSTEM" | "STARTUP" | "INVESTMENT" | "PROGRAM" | "COMPANY";
  target_value: number;
  current_value: number;
  unit: string;
  period_start: string;
  period_end: string;
  achievement_rate: number;
  tenant?: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardData {
  ecosystem: {
    total_startups: number;
    verified_startups: number;
    total_companies: number;
    verified_companies: number;
    active_programs: number;
    total_funds: number;
  };
  startups: {
    stage_distribution: { stage: string; count: number }[];
    industry_distribution: { industry: string; count: number }[];
    new_startups_last_30_days: number;
  };
  investments: {
    total_invested: number;
    average_investment: number;
    investments_by_round: { round_type: string; total: number; count: number }[];
    open_opportunities: number;
  };
  programs: {
    applications_by_status: { status: string; count: number }[];
    acceptance_rate: number;
    active_programs: number;
  };
}

export interface JobPosting {
  id: string;
  startup: string;
  startup_name: string;
  startup_logo?: string;
  title: string;
  slug: string;
  description: string;
  requirements: string;
  responsibilities: string;
  job_type: string;
  experience_level: string;
  location: string;
  is_remote: boolean;
  salary_min?: number;
  salary_max?: number;
  salary_currency: string;
  skills_required: string[];
  benefits: string[];
  status: "DRAFT" | "OPEN" | "PAUSED" | "CLOSED" | "FILLED";
  deadline?: string;
  views_count: number;
  applications_count: number;
  created_at: string;
}

export interface JobApplication {
  id: string;
  job: string;
  job_title: string;
  startup_name: string;
  applicant_name: string;
  applicant_email: string;
  applicant_phone: string;
  resume: string;
  cover_letter: string;
  portfolio_url: string;
  linkedin_url: string;
  experience_years?: number;
  skills: string[];
  status: string;
  rating?: number;
  review_notes: string;
  interview_date?: string;
  interview_notes: InterviewNote[];
  created_at: string;
}

export interface InterviewNote {
  id: string;
  round_name: string;
  notes: string;
  rating?: number;
  recommendation: string;
  interviewer_name: string;
  created_at: string;
}

export interface LandingPage {
  id: string;
  startup: string;
  startup_name: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  meta_title: string;
  meta_description: string;
  theme: Record<string, string>;
  navbar_links: { label: string; href: string }[];
  footer_text: string;
  sections: PageSection[];
  team_members: TeamMember[];
  published_at?: string;
  created_at: string;
  updated_at: string;
}

export interface PageSection {
  id: string;
  section_type: string;
  title: string;
  subtitle: string;
  content: Record<string, unknown>;
  background_image?: string;
  config: Record<string, string>;
  order: number;
  is_visible: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  photo?: string;
  linkedin: string;
  order: number;
}

export interface Feedback {
  id: string;
  user: string;
  user_name: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  screenshot?: string;
  admin_response: string;
  votes_count: number;
  is_public: boolean;
  has_voted: boolean;
  comments: FeedbackComment[];
  created_at: string;
}

export interface FeedbackComment {
  id: string;
  body: string;
  user_name: string;
  is_admin_reply: boolean;
  created_at: string;
}

export interface FeatureUpdate {
  id: string;
  title: string;
  description: string;
  version: string;
  update_type: string;
  is_published: boolean;
  published_at?: string;
  author_name: string;
  image?: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user: string;
  user_email: string;
  tenant?: string;
  action: string;
  resource_type: string;
  resource_id: string;
  description: string;
  ip_address: string;
  timestamp: string;
}

export interface SecurityIncident {
  id: string;
  title: string;
  description: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status: "OPEN" | "INVESTIGATING" | "RESOLVED" | "CLOSED";
  reported_by?: string;
  resolution: string;
  created_at: string;
}

export interface HiringDashboard {
  total_jobs: number;
  open_jobs: number;
  total_applications: number;
  pipeline: Record<string, number>;
  applications_trend: { day: string; count: number }[];
  top_jobs: { id: string; title: string; app_count: number }[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
