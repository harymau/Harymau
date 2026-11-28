/** Values that are safe to expose to the browser. */
export const publicConfig = {
  supabaseConfigured: !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  appName: "Birth Intelligence",
  tagline: "Your Birth Data. Multiple Traditions. One Intelligent Profile.",
};
