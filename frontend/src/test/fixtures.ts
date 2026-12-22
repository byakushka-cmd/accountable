import type {
  Activity,
  Contact,
  DashboardData,
  Deal,
  DeletePreview,
  Meta,
  Organization,
  PipelineBoard,
  TimelineItem,
} from "../lib/types";

export const organization: Organization = {
  id: 1,
  name: "Atlas Freight",
  website: "atlas.example",
  industry: "Logistics",
  notes: "Key account",
  contact_count: 1,
  open_deal_count: 1,
  open_value: 12000,
  contacts: [
    {
      id: 1,
      name: "Rita Gomez",
      email: "rita@atlas.example",
      phone: "1",
      job_title: "VP",
      organization_id: 1,
      organization_name: "Atlas Freight",
      status: "customer",
      status_label: "Customer",
    },
  ],
  deals: [
    {
      id: 1,
      name: "TMS rollout",
      organization_id: 1,
      main_contact_id: 1,
      organization_name: "Atlas Freight",
      main_contact_name: "Rita Gomez",
      stage: "proposal",
      stage_label: "Proposal",
      value: 12000,
      probability: 50,
      close_date: "2026-12-30",
      position: 0,
      expected_revenue: 6000,
      late: false,
      days_late: null,
      set_by_hand: false,
    },
  ],
};

export const otherOrganization: Organization = {
  id: 2,
  name: "Harbor and Pine",
  website: null,
  industry: "Retail",
  notes: null,
  contact_count: 1,
  open_deal_count: 0,
  open_value: 0,
};

export const contact: Contact = {
  id: 1,
  name: "Rita Gomez",
  email: "rita@atlas.example",
  phone: "1",
  job_title: "VP",
  organization_id: 1,
  organization_name: "Atlas Freight",
  status: "customer",
  status_label: "Customer",
  deals: organization.deals,
  timeline: [],
};

export const otherContact: Contact = {
  id: 2,
  name: "Leo Martins",
  email: "leo@harbor.example",
  phone: "2",
  job_title: "IT",
  organization_id: 2,
  organization_name: "Harbor and Pine",
  status: "lead",
  status_label: "Lead",
};

export const harborContact: Contact = {
  id: 3,
  name: "Sam Ortiz",
  email: "sam@harbor.example",
  phone: "3",
  job_title: "Ops",
  organization_id: 2,
  organization_name: "Harbor and Pine",
  status: "qualified",
  status_label: "Qualified",
};

export const deal: Deal = {
  id: 1,
  name: "TMS rollout",
  organization_id: 1,
  main_contact_id: 1,
  organization_name: "Atlas Freight",
  main_contact_name: "Rita Gomez",
  stage: "proposal",
  stage_label: "Proposal",
  value: 12000,
  probability: 50,
  close_date: "2026-12-30",
  position: 0,
  expected_revenue: 6000,
  late: false,
  days_late: null,
  set_by_hand: false,
  timeline: [],
};

export const lateDeal: Deal = {
  ...deal,
  id: 2,
  name: "Intake upgrade",
  stage: "qualified",
  stage_label: "Qualified",
  value: 18500,
  probability: 40,
  close_date: "2026-12-10",
  expected_revenue: 7400,
  late: true,
  days_late: 11,
  set_by_hand: true,
};

export const activity: Activity = {
  id: 10,
  type: "call",
  type_label: "Call",
  description: "Intro call",
  contact_id: 1,
  deal_id: 1,
  happened_at: "2026-12-20T10:00:00",
  follow_up_date: "2026-12-22",
  done: false,
};

export const activityItem: TimelineItem = {
  ...activity,
  kind: "activity",
  at: activity.happened_at,
};

export const stageChangeItem: TimelineItem = {
  id: 11,
  type: "note",
  description: "",
  contact_id: null,
  deal_id: 1,
  happened_at: "2026-12-19T09:00:00",
  follow_up_date: null,
  done: false,
  kind: "stage_change",
  at: "2026-12-19T09:00:00",
  label: "Moved to Proposal",
  deal_name: "TMS rollout",
};

export const meta: Meta = {
  today: "2026-12-21",
  stages: [
    { key: "new", label: "New", probability: 10 },
    { key: "qualified", label: "Qualified", probability: 25 },
    { key: "proposal", label: "Proposal", probability: 50 },
    { key: "negotiation", label: "Negotiation", probability: 75 },
    { key: "won", label: "Won", probability: 100 },
    { key: "lost", label: "Lost", probability: 0 },
  ],
};

export const dashboard: DashboardData = {
  today: "2026-12-21",
  open_pipeline: 50000,
  open_count: 3,
  expected_revenue: 18000,
  revenue_won: 80000,
  deals_won: 4,
  months: ["2026-11", "2026-12"],
  revenue_by_month: [10000, 20000],
  deals_won_by_month: [1, 2],
  funnel: [
    {
      stage: "new",
      label: "New",
      value: 10000,
      count: 1,
      expected_revenue: 1000,
    },
    {
      stage: "qualified",
      label: "Qualified",
      value: 20000,
      count: 2,
      expected_revenue: 5000,
    },
    {
      stage: "proposal",
      label: "Proposal",
      value: 0,
      count: 0,
      expected_revenue: 0,
    },
    {
      stage: "negotiation",
      label: "Negotiation",
      value: 0,
      count: 0,
      expected_revenue: 0,
    },
  ],
  recent: [
    {
      kind: "activity",
      id: 1,
      at: "2026-12-21T10:00:00",
      text: "Called Rita Gomez",
    },
  ],
  overdue: [
    {
      ...activity,
      id: 21,
      description: "Call Rita",
      state: "overdue",
      due_label: "2026-12-16",
    },
  ],
  coming_up: [
    {
      ...activity,
      id: 22,
      description: "Email Leo",
      state: "coming_up",
      due_label: "Today",
    },
    {
      ...activity,
      id: 23,
      description: "Send proposal",
      state: "coming_up",
      due_label: "2026-12-23",
    },
  ],
};

export const emptyDashboard: DashboardData = {
  ...dashboard,
  recent: [],
  overdue: [],
  coming_up: [],
};

export function pipelineBoard(): PipelineBoard {
  return {
    today: "2026-12-21",
    open_value: 30500,
    open_count: 2,
    expected_revenue: 13400,
    columns: [
      {
        stage: "new",
        label: "New",
        cards: [],
        count: 0,
        value: 0,
        expected_revenue: 0,
        this_quarter: false,
      },
      {
        stage: "qualified",
        label: "Qualified",
        cards: [lateDeal],
        count: 1,
        value: 18500,
        expected_revenue: 7400,
        this_quarter: false,
      },
      {
        stage: "proposal",
        label: "Proposal",
        cards: [deal],
        count: 1,
        value: 12000,
        expected_revenue: 6000,
        this_quarter: false,
      },
      {
        stage: "negotiation",
        label: "Negotiation",
        cards: [],
        count: 0,
        value: 0,
        expected_revenue: 0,
        this_quarter: false,
      },
      {
        stage: "won",
        label: "Won",
        cards: [],
        count: 0,
        value: 0,
        expected_revenue: 0,
        this_quarter: true,
      },
      {
        stage: "lost",
        label: "Lost",
        cards: [],
        count: 0,
        value: 0,
        expected_revenue: 0,
        this_quarter: true,
      },
    ],
  };
}

export const deletePreview: DeletePreview = {
  blocked: false,
  record: { id: 1, name: "Atlas Freight" },
  contacts: [{ id: 1, name: "Rita Gomez" }],
  deals: [{ id: 1, name: "TMS rollout" }],
  activities: [{ id: 10, name: "Intro call" }],
  blocking_deals: [],
};

export const contactDeletePreview: DeletePreview = {
  blocked: false,
  record: { id: 1, name: "Rita Gomez" },
  contacts: [],
  deals: [],
  activities: [],
  blocking_deals: [],
};

export const dealDeletePreview: DeletePreview = {
  blocked: false,
  record: { id: 1, name: "TMS rollout" },
  contacts: [],
  deals: [],
  activities: [],
  blocking_deals: [],
};
