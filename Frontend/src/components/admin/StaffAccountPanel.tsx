"use client";

import { UserCog } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  fetchAdminUsers,
  patchAdminUser,
  type AdminUserRow,
} from "@/lib/api/admin-users";
import type { Dictionary } from "@/types";

type StaffAccountPanelProps = {
  copy: Dictionary["admin"]["staffAccount"];
};

export function StaffAccountPanel({ copy }: StaffAccountPanelProps) {
  const [staff, setStaff] = useState<AdminUserRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const r = await fetchAdminUsers();
    setLoading(false);
    if (!r.ok) {
      setError(copy.loadFailed);
      setStaff(null);
      return;
    }
    const row = r.users.find((u) => u.role === "staff") ?? null;
    setStaff(row);
    if (row) setUsername(row.username);
  }, [copy.loadFailed]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!staff) return;
    setError(null);
    setSuccess(null);
    const nextUsername = username.trim();
    const nextPassword = password.trim();
    const confirm = passwordConfirm.trim();
    if (!nextUsername) return;
    if (nextPassword && nextPassword !== confirm) {
      setError(copy.passwordMismatch);
      return;
    }
    const payload: { username?: string; password?: string } = {};
    if (nextUsername !== staff.username) payload.username = nextUsername;
    if (nextPassword) payload.password = nextPassword;
    if (!payload.username && !payload.password) return;

    setSaving(true);
    const r = await patchAdminUser(staff.id, payload);
    setSaving(false);
    if (!r.ok) {
      setError(r.detail || copy.saveFailed);
      return;
    }
    setStaff(r.user);
    setUsername(r.user.username);
    setPassword("");
    setPasswordConfirm("");
    setSuccess(copy.saveSuccess);
  }

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-white/[0.04] to-transparent p-6 md:p-8">
      <div className="mb-6 flex items-start gap-3">
        <UserCog className="mt-0.5 h-5 w-5 shrink-0 text-gold/70" strokeWidth={1.5} />
        <div>
          <h2 className="font-heading text-xl font-bold text-light">{copy.title}</h2>
          <p className="mt-1 text-sm text-light/50">{copy.subtitle}</p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-light/45">{copy.saving}</p>
      ) : !staff ? (
        <p className="text-sm text-amber-300/85">{copy.noStaffAccount}</p>
      ) : (
        <form onSubmit={(e) => void handleSave(e)} className="max-w-md space-y-4">
          <p className="text-xs text-light/45">
            {copy.currentUsername}:{" "}
            <span className="font-mono text-light/75">{staff.username}</span>
          </p>
          <label className="block">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-light/40">
              {copy.usernameLabel}
            </span>
            <input
              type="text"
              autoComplete="off"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-white/12 bg-[#0a0a0a] px-4 py-2.5 text-sm text-light outline-none focus:border-gold/40"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-light/40">
              {copy.passwordLabel}
            </span>
            <input
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/12 bg-[#0a0a0a] px-4 py-2.5 text-sm text-light outline-none focus:border-gold/40"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-light/40">
              {copy.passwordConfirmLabel}
            </span>
            <input
              type="password"
              autoComplete="new-password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/12 bg-[#0a0a0a] px-4 py-2.5 text-sm text-light outline-none focus:border-gold/40"
            />
          </label>
          {error ? (
            <p className="text-sm text-red-400/90" role="alert">
              {error}
            </p>
          ) : null}
          {success ? (
            <p className="text-sm text-emerald-400/90" role="status">
              {success}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl border border-gold/45 bg-gold/[0.14] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-gold transition hover:bg-gold/25 disabled:opacity-40"
          >
            {saving ? copy.saving : copy.save}
          </button>
        </form>
      )}
    </section>
  );
}
