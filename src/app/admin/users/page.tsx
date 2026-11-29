import { adminContext, adminUsers } from "@/lib/data/admin";
import { SectionHeading, EmptyState } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { RoleToggle } from "@/components/admin/actions";

export default async function AdminUsers() {
  const ctx = await adminContext();
  const users = ctx.mode === "admin" ? await adminUsers(ctx.admin) : [];
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Admin" title="Pengguna & peran" description="Hanya pengguna yang pernah memakai aplikasi ini (punya baris di schema birth_intel). Pengguna aplikasi lain di proyek Supabase yang sama tidak ditampilkan." />
      {users.length === 0 ? <EmptyState title={ctx.mode === "demo" ? "Tidak ada data di mode demo" : "Belum ada pengguna"} /> : (
        <div className="glass overflow-x-auto rounded-3xl border">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-white/[0.04] text-[11px] uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">Pengguna</th><th className="px-4 py-3">Peran</th><th className="px-4 py-3">Profil</th><th className="px-4 py-3">Laporan</th><th className="px-4 py-3">Bergabung</th><th className="px-4 py-3" /></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-white/10">
                  <td className="px-4 py-3"><span className="font-medium">{u.display_name ?? "—"}</span><span className="block text-xs text-muted">{u.email ?? u.id}</span></td>
                  <td className="px-4 py-3"><Badge className={u.role === "admin" ? "border-violet-400/40 text-violet-200" : "border-white/15 text-ink-2"}>{u.role}</Badge></td>
                  <td className="px-4 py-3">{u.profiles}</td>
                  <td className="px-4 py-3">{u.reports}</td>
                  <td className="px-4 py-3 text-xs text-muted">{new Date(u.created_at).toLocaleDateString("id-ID")}</td>
                  <td className="px-4 py-3 text-right">{ctx.mode === "admin" && u.id !== ctx.userId ? <RoleToggle id={u.id} role={u.role} /> : <span className="text-xs text-muted">{u.id === (ctx.mode === "admin" ? ctx.userId : "") ? "akun kamu" : ""}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
