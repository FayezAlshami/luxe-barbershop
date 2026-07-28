"use client";

import { useCallback, useEffect, useState } from "react";
import { Share2, Trash2 } from "lucide-react";
import {
  createAdminSocialAccount,
  deleteAdminSocialAccount,
  fetchAdminSocialAccounts,
  patchAdminSocialAccount,
  type AdminSocialAccount,
} from "@/lib/api/admin-social-accounts";
import { fetchAdminBranches, type AdminBranch } from "@/lib/api/admin-branches";
import { BRANCHES_UPDATED_EVENT } from "@/lib/api/branches-public";

const PLATFORMS = ["instagram", "facebook", "tiktok", "youtube", "x"] as const;

type Draft = {
  branch_id: string;
  platform: string;
  url: string;
  username: string;
  label: string;
  sort_order: string;
  is_active: boolean;
};

function emptyDraft(): Draft {
  return {
    branch_id: "",
    platform: "instagram",
    url: "",
    username: "",
    label: "",
    sort_order: "0",
    is_active: true,
  };
}

export function SocialAccountsManager() {
  const [accounts, setAccounts] = useState<AdminSocialAccount[]>([]);
  const [branches, setBranches] = useState<AdminBranch[]>([]);
  const [filterBranch, setFilterBranch] = useState<string>("all");
  const [newDraft, setNewDraft] = useState<Draft>(emptyDraft());
  const [editing, setEditing] = useState<Record<string, Draft>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<
    { kind: "success" | "error"; text: string } | null
  >(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [branchRows, accountRows] = await Promise.all([
      fetchAdminBranches(),
      fetchAdminSocialAccounts(),
    ]);
    setBranches(branchRows ?? []);
    setAccounts(accountRows ?? []);
    const nextEditing: Record<string, Draft> = {};
    for (const a of accountRows ?? []) {
      nextEditing[a.id] = {
        branch_id: a.branch_id ?? "",
        platform: a.platform,
        url: a.url,
        username: a.username,
        label: a.label,
        sort_order: String(a.sort_order),
        is_active: a.is_active,
      };
    }
    setEditing(nextEditing);
    setLoading(false);
    if (!accountRows) setMessage({ kind: "error", text: "Failed to load social accounts." });
  }, []);

  useEffect(() => {
    void load();
    const onBranches = () => void load();
    window.addEventListener(BRANCHES_UPDATED_EVENT, onBranches);
    return () => window.removeEventListener(BRANCHES_UPDATED_EVENT, onBranches);
  }, [load]);

  const filtered = accounts.filter((a) => {
    if (filterBranch === "all") return true;
    if (filterBranch === "global") return !a.branch_id;
    return a.branch_id === filterBranch;
  });

  async function createAccount() {
    if (!newDraft.url.trim() || !newDraft.platform.trim()) {
      setMessage({ kind: "error", text: "Platform and URL are required." });
      return;
    }
    setSavingId("new");
    const result = await createAdminSocialAccount({
      branch_id: newDraft.branch_id.trim() || null,
      platform: newDraft.platform.trim(),
      url: newDraft.url.trim(),
      username: newDraft.username.trim(),
      label: newDraft.label.trim(),
      sort_order: Number(newDraft.sort_order) || 0,
      is_active: newDraft.is_active,
    });
    setSavingId(null);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail });
      return;
    }
    setNewDraft(emptyDraft());
    setMessage({ kind: "success", text: "Social account created." });
    await load();
  }

  async function saveAccount(id: string) {
    const draft = editing[id];
    if (!draft) return;
    setSavingId(id);
    const result = await patchAdminSocialAccount(id, {
      branch_id: draft.branch_id.trim() || null,
      platform: draft.platform.trim(),
      url: draft.url.trim(),
      username: draft.username.trim(),
      label: draft.label.trim(),
      sort_order: Number(draft.sort_order) || 0,
      is_active: draft.is_active,
    });
    setSavingId(null);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail });
      return;
    }
    setMessage({ kind: "success", text: "Social account saved." });
    await load();
  }

  async function removeAccount(id: string) {
    if (!window.confirm("Delete this social account?")) return;
    setSavingId(id);
    const result = await deleteAdminSocialAccount(id);
    setSavingId(null);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail });
      return;
    }
    setMessage({ kind: "success", text: "Social account deleted." });
    await load();
  }

  if (loading) {
    return (
      <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 md:p-8">
        <p className="text-sm text-light/50">Loading social accounts…</p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 md:p-8">
      <div className="mb-6 flex items-start gap-3">
        <Share2 className="mt-0.5 h-5 w-5 shrink-0 text-gold" strokeWidth={1.5} />
        <div>
          <h2 className="font-heading text-xl font-bold text-light">Social accounts</h2>
          <p className="mt-1 max-w-2xl text-sm text-light/55">
            Manage branch-specific and site-wide social links shown on the public site.
          </p>
        </div>
      </div>

      {message ? (
        <p
          className={`mb-6 text-sm ${message.kind === "success" ? "text-emerald-400/90" : "text-red-400/90"}`}
          role="status"
        >
          {message.text}
        </p>
      ) : null}

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <label className="text-xs text-light/50">
          Filter
          <select
            value={filterBranch}
            onChange={(e) => setFilterBranch(e.target.value)}
            className="ml-2 border border-white/10 bg-black/30 px-2 py-1.5 text-xs text-light"
          >
            <option value="all">All</option>
            <option value="global">Site-wide</option>
            {branches.map((b) => (
              <option key={b.uuid} value={b.uuid}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mb-8 rounded border border-gold/20 bg-primary-dark/40 p-4">
        <h3 className="font-heading text-sm font-semibold text-gold">Add account</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <select
            value={newDraft.branch_id}
            onChange={(e) => setNewDraft((d) => ({ ...d, branch_id: e.target.value }))}
            className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
          >
            <option value="">Site-wide</option>
            {branches.map((b) => (
              <option key={b.uuid} value={b.uuid}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            value={newDraft.platform}
            onChange={(e) => setNewDraft((d) => ({ ...d, platform: e.target.value }))}
            className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
          >
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <input
            value={newDraft.url}
            onChange={(e) => setNewDraft((d) => ({ ...d, url: e.target.value }))}
            placeholder="URL"
            className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light md:col-span-2"
          />
          <input
            value={newDraft.username}
            onChange={(e) => setNewDraft((d) => ({ ...d, username: e.target.value }))}
            placeholder="Username (optional)"
            className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
          />
          <input
            value={newDraft.label}
            onChange={(e) => setNewDraft((d) => ({ ...d, label: e.target.value }))}
            placeholder="Label (optional)"
            className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
          />
        </div>
        <button
          type="button"
          disabled={savingId === "new"}
          onClick={() => void createAccount()}
          className="mt-4 border border-gold/50 bg-gold/15 px-4 py-2 text-xs font-semibold text-gold disabled:opacity-40"
        >
          {savingId === "new" ? "Saving…" : "Add account"}
        </button>
      </div>

      <div className="space-y-4">
        {filtered.map((account) => {
          const draft = editing[account.id];
          if (!draft) return null;
          const branchName =
            branches.find((b) => b.uuid === account.branch_id)?.name ?? "Site-wide";

          return (
            <div
              key={account.id}
              className="rounded border border-white/10 bg-primary-dark/50 p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-gold">{branchName}</p>
                  <p className="font-mono text-[10px] text-light/35">{account.id}</p>
                </div>
                <span className="text-[10px] uppercase tracking-wider text-light/40">
                  {account.platform}
                </span>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <select
                  value={draft.branch_id}
                  onChange={(e) =>
                    setEditing((prev) => ({
                      ...prev,
                      [account.id]: { ...draft, branch_id: e.target.value },
                    }))
                  }
                  className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
                >
                  <option value="">Site-wide</option>
                  {branches.map((b) => (
                    <option key={b.uuid} value={b.uuid}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <select
                  value={draft.platform}
                  onChange={(e) =>
                    setEditing((prev) => ({
                      ...prev,
                      [account.id]: { ...draft, platform: e.target.value },
                    }))
                  }
                  className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <input
                  value={draft.url}
                  onChange={(e) =>
                    setEditing((prev) => ({
                      ...prev,
                      [account.id]: { ...draft, url: e.target.value },
                    }))
                  }
                  className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light md:col-span-2"
                />
                <input
                  value={draft.username}
                  onChange={(e) =>
                    setEditing((prev) => ({
                      ...prev,
                      [account.id]: { ...draft, username: e.target.value },
                    }))
                  }
                  placeholder="Username"
                  className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
                />
                <input
                  value={draft.sort_order}
                  onChange={(e) =>
                    setEditing((prev) => ({
                      ...prev,
                      [account.id]: { ...draft, sort_order: e.target.value },
                    }))
                  }
                  placeholder="Sort order"
                  className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
                />
              </div>
              <label className="mt-3 flex items-center gap-2 text-xs text-light/60">
                <input
                  type="checkbox"
                  checked={draft.is_active}
                  onChange={(e) =>
                    setEditing((prev) => ({
                      ...prev,
                      [account.id]: { ...draft, is_active: e.target.checked },
                    }))
                  }
                  className="accent-gold"
                />
                Active
              </label>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={savingId === account.id}
                  onClick={() => void saveAccount(account.id)}
                  className="border border-gold/50 bg-gold/15 px-3 py-2 text-xs font-semibold text-gold disabled:opacity-40"
                >
                  {savingId === account.id ? "Saving…" : "Save"}
                </button>
                <button
                  type="button"
                  disabled={savingId === account.id}
                  onClick={() => void removeAccount(account.id)}
                  className="inline-flex items-center gap-1 border border-red-500/40 px-3 py-2 text-xs font-semibold text-red-300 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
