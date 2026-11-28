export const MARKETING_NAV = [
  { href: "/systems", label: "Systems" },
  { href: "/methodology", label: "Methodology" },
  { href: "/calculator", label: "Calculator" },
  { href: "/sample-report", label: "Sample report" },
  { href: "/pricing", label: "Pricing" },
];

export const APP_NAV: { group: string; items: { href: string; label: string; icon: string; desc: string }[] }[] = [
  {
    group: "Workspace",
    items: [
      { href: "/dashboard", label: "Overview", icon: "LayoutDashboard", desc: "Profiles, reports and research status" },
      { href: "/dashboard/profiles", label: "Birth profiles", icon: "Users", desc: "Saved birth data" },
      { href: "/dashboard/profiles/new", label: "New profile", icon: "UserPlus", desc: "Onboarding form" },
    ],
  },
  {
    group: "Analysis",
    items: [
      { href: "/dashboard/reports", label: "Reports", icon: "FileText", desc: "Long-form interpretations" },
      { href: "/dashboard/yearly", label: "Yearly cycles", icon: "CalendarRange", desc: "Annual analysis for any year" },
      { href: "/dashboard/compare", label: "Cross-system", icon: "GitCompare", desc: "Compare systems side by side" },
    ],
  },
  {
    group: "Research",
    items: [
      { href: "/dashboard/research", label: "Research center", icon: "Library", desc: "Sources, claims and freshness" },
      { href: "/dashboard/systems", label: "Systems & methods", icon: "Layers", desc: "Status and methodology" },
    ],
  },
  {
    group: "Account",
    items: [
      { href: "/dashboard/billing", label: "Purchases & PDFs", icon: "CreditCard", desc: "Unlocked reports and PDF passwords" },
      { href: "/dashboard/settings", label: "Settings", icon: "Settings", desc: "Preferences, AI provider, privacy" },
    ],
  },
];
