/**
 * Isolation settings so this app can share a Supabase project with other apps:
 * its own Postgres schema and its own session cookie name.
 */
export const DB_SCHEMA = "birth_intel";
export const AUTH_COOKIE_NAME = "sb-birth-intel-auth";
