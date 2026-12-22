export type Status = "lead" | "qualified" | "customer";
export type Stage =
  "new" | "qualified" | "proposal" | "negotiation" | "won" | "lost";
export type ActivityType = "note" | "call" | "email";

export type Organization = {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contact_count?: number;
  open_deal_count?: number;
  open_value?: number;
  contacts?: Contact[];
  deals?: Deal[];
};

export type Contact = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number;
  organization_name?: string;
  status: Status;
  status_label?: string;
  organization?: Organization;
  deals?: Deal[];
  timeline?: TimelineItem[];
};

export type Deal = {
  id: number;
  name: string;
  organization_id: number;
  main_contact_id: number;
  organization_name?: string;
  main_contact_name?: string;
  stage: Stage;
  stage_label?: string;
  value: number;
  probability: number;
  close_date: string;
  position: number;
  expected_revenue: number;
  late: boolean;
  days_late: number | null;
  set_by_hand: boolean;
  organization?: Organization;
  main_contact?: Contact;
  timeline?: TimelineItem[];
};

export type Activity = {
  id: number;
  type: ActivityType;
  type_label?: string;
  description: string;
  contact_id: number | null;
  deal_id: number | null;
  happened_at: string;
  follow_up_date: string | null;
  done: boolean;
};

export type TimelineItem = Activity & {
  kind: "activity" | "stage_change";
  at: string;
  label?: string;
  deal_name?: string;
  from_stage_label?: string;
  to_stage_label?: string;
};

export type DeletePreview = {
  blocked: boolean;
  record: { id: number; name: string };
  contacts: { id: number; name: string }[];
  deals: { id: number; name: string }[];
  activities: { id: number; name: string }[];
  blocking_deals: { id: number; name: string }[];
  stage_changes?: number;
};

export type PipelineColumn = {
  stage: Stage;
  label: string;
  cards: Deal[];
  count: number;
  value: number;
  expected_revenue: number;
  this_quarter: boolean;
};

export type PipelineBoard = {
  today: string;
  open_value: number;
  open_count: number;
  expected_revenue: number;
  columns: PipelineColumn[];
};

export type DashboardData = {
  today: string;
  open_pipeline: number;
  open_count: number;
  expected_revenue: number;
  revenue_won: number;
  deals_won: number;
  months: string[];
  revenue_by_month: number[];
  deals_won_by_month: number[];
  funnel: {
    stage: Stage;
    label: string;
    value: number;
    count: number;
    expected_revenue: number;
  }[];
  recent: { kind: string; id: number; at: string; text: string }[];
  overdue: FollowUp[];
  coming_up: FollowUp[];
};

export type FollowUp = Activity & {
  state: "overdue" | "coming_up";
  due_label: string;
  contact_name?: string | null;
  deal_name?: string | null;
};

export type Meta = {
  today: string;
  stages: { key: Stage; label: string; probability: number }[];
};

export const STAGE_PROBABILITY: Record<Stage, number> = {
  new: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
};

export const STAGE_LABELS: Record<Stage, string> = {
  new: "New",
  qualified: "Qualified",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};
