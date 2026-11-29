import { adminContext, adminUsers } from "@/lib/data/admin";
import { getT } from "@/i18n/server";
import { SectionHeading, EmptyState } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { RoleToggle } from "@/components/admin/actions";

export default async function AdminUsers() {
  const ctx = await adminContext();
  const { lang, t } = await getT();
  const loc = lang === "en" ? "en-GB" : "id-ID";
  const users = ctx.mode === "admin" ? await adminUsers(ctx.admin) : [];
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Admin" title={t("Pengguna & peran", "Users & roles")} description={t("Hanya pengguna yang pernah memakai aplikasi ini (punya baris di schema birth_intel). Pengguna aplikasi lain di proyek Supabase yang sama tidak ditampilkan.", "Only users who have used this app (have a row in the birth_intel schema). Users of other apps in the same Supabase project are not shown.")} />
      {users.length === 0 ? <EmptyState title={ctx.mode === "demo" ? t("Tidak ada data di mode demo", "No data in demo mode") : t("Belum ada pengguna", "No users yet")} /> : (
        <div className="glass overflow-x-auto rounded-3xl border">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-white/[0.04] text-[11px] uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">{t("Pengguna", "User")}</th><th className="px-4 py-3">{t("Peran", "Role")}</th><th className="px-4 py-3">{t("Profil", "Profiles")}</th><th className="px-4 py-3">{t("Laporan", "Reports")}</th><th className="px-4 py-3">{t("Bergabung", "Joined")}</th><th className="px-4 py-3" /></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-white/10">
                  <td className="px-4 py-3"><span className="font-medium">{u.display_name ?? "—"}</span><span className="block text-xs text-muted">{u.email ?? u.id}</span></td>
                  <td className="px-4 py-3"><Badge className={u.role === "admin" ? "border-violet-400/40 text-violet-200" : "border-white/15 text-ink-2"}>{u.role}</Badge></td>
                  <td className="px-4 py-3">{u.profiles}</td>
                  <td className="px-4 py-3">{u.reports}</td>
                  <td className="px-4 py-3 text-xs text-muted">{new Date(u.created_at).toLocaleDateString(loc)}</td>
                  <td className="px-4 py-3 text-right">{ctx.mode === "admin" && u.id !== ctx.userId ? <RoleToggle id={u.id} role={u.role} /> : <span className="text-xs text-muted">{u.id === (ctx.mode === "admin" ? ctx.userId : "") ? t("akun kamu", "your account") : ""}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
