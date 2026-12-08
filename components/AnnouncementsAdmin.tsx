"use client";

import { useCallback, useEffect, useState } from "react";
import type { Announcement } from "@/lib/announcements";
import { fmtDate } from "@/lib/announcements";

async function api(path: string, init?: RequestInit) {
  const res = await fetch(path, init);
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, json };
}
const jsonInit = (method: string, body: object): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

function today(): string {
  const j = new Date(Date.now() + 9 * 60 * 60 * 1000); // 日本時間
  return j.toISOString().slice(0, 10);
}

export default function AnnouncementsAdmin() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [ready, setReady] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [date, setDate] = useState(today());
  const [editing, setEditing] = useState<{ id: string; title: string; body: string; published_at: string } | null>(null);

  const load = useCallback(async () => {
    const r = await api("/api/admin/announcements");
    if (!r.ok && r.json?.ready !== false) {
      setError("読み込めませんでした。");
      return;
    }
    setReady(r.json.ready !== false);
    setItems(r.json.items ?? []);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function run(fn: () => Promise<{ ok: boolean; json: any }>, onOk?: () => void) {
    setBusy(true);
    setError(null);
    try {
      const r = await fn();
      if (!r.ok) {
        setError(r.json?.error || "うまくいきませんでした。");
        return;
      }
      onOk?.();
      await load();
    } catch {
      setError("通信に失敗しました。");
    } finally {
      setBusy(false);
    }
  }

  const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900";
  const btn = "rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-60";
  const ghost = "rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-60";

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-xl font-bold text-slate-900">お知らせ・更新情報（管理者用）</h1>
      <p className="text-sm text-slate-600">ここで追加すると、会員のホームの「お知らせ」と、お知らせ一覧に出ます。</p>
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {ready === false && (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">お知らせ用のテーブルが、まだ作られていません（supabase/announcements.sql を実行してください）。</p>
      )}

      {ready !== false && (
        <>
          <div className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-sm font-bold text-slate-900">新しいお知らせ</p>
            <input className={input} value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} placeholder="タイトル（例：○○機能を追加しました）" />
            <textarea className={input} rows={3} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="詳しい説明（任意）" />
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs text-slate-600">
                日付 <input type="date" className="ml-1 rounded-lg border border-slate-300 px-2 py-1 text-sm" value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
              <button
                className={btn}
                disabled={busy || !title.trim()}
                onClick={() => run(() => api("/api/admin/announcements", jsonInit("POST", { title, body, published_at: date })), () => { setTitle(""); setBody(""); })}
              >
                追加（すぐに公開）
              </button>
            </div>
          </div>

          <ul className="space-y-3">
            {items.map((a) =>
              editing?.id === a.id ? (
                <li key={a.id} className="space-y-2 rounded-2xl border border-slate-400 bg-white p-4">
                  <input className={input} value={editing.title} maxLength={100} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
                  <textarea className={input} rows={3} maxLength={2000} value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} />
                  <input type="date" className="rounded-lg border border-slate-300 px-2 py-1 text-sm" value={editing.published_at} onChange={(e) => setEditing({ ...editing, published_at: e.target.value })} />
                  <div className="flex gap-2">
                    <button className={btn} disabled={busy} onClick={() => run(() => api(`/api/admin/announcements/${a.id}`, jsonInit("PATCH", { title: editing.title, body: editing.body, published_at: editing.published_at })), () => setEditing(null))}>保存</button>
                    <button className={ghost} onClick={() => setEditing(null)}>やめる</button>
                  </div>
                </li>
              ) : (
                <li key={a.id} className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-sm">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500">
                      {fmtDate(a.published_at)}
                      {!a.published && <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-700">非公開</span>}
                    </p>
                    <p className="text-sm font-bold text-slate-900">{a.title}</p>
                    {a.body && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-600">{a.body}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col gap-1.5">
                    <button className={ghost} disabled={busy} onClick={() => run(() => api(`/api/admin/announcements/${a.id}`, jsonInit("PATCH", { published: !a.published })))}>
                      {a.published ? "非公開にする" : "公開する"}
                    </button>
                    <button className={ghost} onClick={() => setEditing({ id: a.id, title: a.title, body: a.body, published_at: a.published_at.slice(0, 10) })}>編集</button>
                    <button
                      className={ghost}
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm(`「${a.title}」を削除します。よろしいですか。`)) run(() => api(`/api/admin/announcements/${a.id}`, { method: "DELETE" }));
                      }}
                    >
                      削除
                    </button>
                  </div>
                </li>
              ),
            )}
            {ready && items.length === 0 && <li className="text-sm text-slate-500">お知らせはまだありません。</li>}
          </ul>
        </>
      )}
    </div>
  );
}
