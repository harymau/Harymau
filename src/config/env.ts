import "server-only";

/**
 * Server-side configuration. Every integration is optional: when a key is
 * missing the feature reports "not configured" instead of pretending to work.
 */
const v = (k: string) => {
  const x = process.env[k];
  return x && x.trim() ? x.trim() : undefined;
};

export const env = {
  appUrl: v("NEXT_PUBLIC_APP_URL") ?? "http://localhost:3000",
  supabaseUrl: v("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: v("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  supabaseServiceRoleKey: v("SUPABASE_SERVICE_ROLE_KEY"),
  anthropicKey: v("ANTHROPIC_API_KEY"),
  anthropicModel: v("ANTHROPIC_MODEL") ?? "claude-opus-5-5",
  geminiKey: v("GEMINI_API_KEY"),
  geminiModel: v("GEMINI_MODEL") ?? "gemini-2.5-pro",
  openaiKey: v("OPENAI_API_KEY"),
  openaiModel: v("OPENAI_MODEL") ?? "gpt-5",
  aiDefaultProvider: (v("AI_DEFAULT_PROVIDER") ?? "anthropic") as "anthropic" | "gemini" | "openai",
  braveKey: v("BRAVE_SEARCH_API_KEY"),
  tavilyKey: v("TAVILY_API_KEY"),
  googleCseKey: v("GOOGLE_CSE_API_KEY"),
  googleCseId: v("GOOGLE_CSE_ID"),
  serpApiKey: v("SERPAPI_API_KEY"),
  researchPrimary: v("RESEARCH_PRIMARY_PROVIDER") ?? "brave",
  googleMapsServerKey: v("GOOGLE_MAPS_SERVER_KEY"),
  paymentProvider: (v("PAYMENT_PROVIDER") ?? "mock") as "midtrans" | "stripe" | "mock",
  midtransServerKey: v("MIDTRANS_SERVER_KEY"),
  midtransProduction: v("MIDTRANS_IS_PRODUCTION") === "true",
  stripeSecretKey: v("STRIPE_SECRET_KEY"),
  stripeWebhookSecret: v("STRIPE_WEBHOOK_SECRET"),
  pdfOwnerSecret: v("PDF_OWNER_PASSWORD_SECRET"),
  cronSecret: v("CRON_SECRET"),
  isProduction: process.env.NODE_ENV === "production" && v("VERCEL_ENV") !== "preview",
};

export const features = {
  supabase: !!(env.supabaseUrl && env.supabaseAnonKey),
  serviceRole: !!(env.supabaseUrl && env.supabaseServiceRoleKey),
  ai: { anthropic: !!env.anthropicKey, gemini: !!env.geminiKey, openai: !!env.openaiKey },
  research: { brave: !!env.braveKey, tavily: !!env.tavilyKey, google_cse: !!(env.googleCseKey && env.googleCseId), serpapi: !!env.serpApiKey },
  googleMaps: !!env.googleMapsServerKey,
  payments: {
    midtrans: !!env.midtransServerKey,
    stripe: !!(env.stripeSecretKey && env.stripeWebhookSecret),
    // The mock provider unlocks reports without payment; it is refused in production.
    mock: !env.isProduction,
  },
};
