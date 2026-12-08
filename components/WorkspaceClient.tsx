"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Brain, ChevronDown, FileText, Folder, ScrollText, Trash2, Pencil, Plus, Upload } from "lucide-react";
import { LIMITS } from "@/lib/workspace";

type Item = {
  id: string;
  kind: "instruction" | "file" | "memory" | "folder";
  title: string;
  content: string;
  folder_id: string | null;
  enabled: boolean;
  size: number;
  created_at: string;
};

const INSTRUCTION_MAX = LIMITS.instructionChars;
const MEMORY_MAX = LIMITS.memoryChars;

// 長い項目は、1行の見出しに畳んでおく（押すと開く）
function preview(i: { title: string; content: string }): string {
  const line = i.content.replace(/\s+/g, " ").trim();
  return line.length > 70 ? line.slice(0, 70) + "…" : line;
}

async function api(path: string, init?: RequestInit) {
  const res = await fetch(path, init);
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, json };
}

function Section({
  icon: Icon,
  title,
  hint,
  count,
  children,
}: {
  icon: any;
  title: string;
  hint: string;
  count?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <Icon size={20} className="mt-0.5 shrink-0 text-ink-soft" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-ink">
            {title}
            {count && <span className="ml-2 text-xs font-normal text-ink-soft">{count}</span>}
          </h2>
          <p className="mt-0.5 text-xs text-ink-soft">{hint}</p>
        </div>
      </div>
      <div className="mt-4 space-y-3">{children}</div>
    </section>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs text-ink-soft">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} aria-label={label} />
      {on ? "反映中" : "停止中"}
    </label>
  );
}

export default function WorkspaceClient() {
  const [items, setItems] = useState<Item[]>([]);
  const [ready, setReady] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string[]>([]);

  const [insTitle, setInsTitle] = useState("");
  const [insText, setInsText] = useState("");
  const [memText, setMemText] = useState("");
  const [folderName, setFolderName] = useState("");
  const [uploadFolder, setUploadFolder] = useState("");
  const [editing, setEditing] = useState<{ id: string; title: string; content: string } | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const r = await api("/api/workspace");
    if (!r.ok) {
      setError("読み込めませんでした。しばらくしてからもう一度お試しください。");
      return;
    }
    setReady(r.json.ready !== false);
    setItems(r.json.items ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const instructions = items.filter((i) => i.kind === "instruction");
  const memories = items.filter((i) => i.kind === "memory");
  const files = items.filter((i) => i.kind === "file");
  const folders = items.filter((i) => i.kind === "folder");

  async function run(fn: () => Promise<{ ok: boolean; json: any }>, onOk?: () => void) {
    setBusy(true);
    setError(null);
    try {
      const r = await fn();
      if (!r.ok) {
        setError(r.json?.error === "not-ready" ? "データ管理の準備（SQLの実行）が、まだ終わっていません。" : r.json?.error || "うまくいきませんでした。");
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

  const post = (body: object) =>
    api("/api/workspace", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const patch = (id: string, body: object) =>
    api(`/api/workspace/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const del = (id: string) => api(`/api/workspace/${id}`, { method: "DELETE" });

  function confirmDelete(label: string, id: string) {
    if (window.confirm(`「${label}」を削除します。よろしいですか。`)) run(() => del(id));
  }

  async function upload(list: FileList | null) {
    if (!list || !list.length) return;
    setBusy(true);
    setError(null);
    setNotice([]);
    try {
      const form = new FormData();
      Array.from(list).forEach((f) => form.append("files", f));
      if (uploadFolder) form.append("folder_id", uploadFolder);
      const r = await api("/api/workspace/upload", { method: "POST", body: form });
      if (!r.ok) {
        setError(
          r.status === 413
            ? "ファイルが大きすぎます（4MBまで）。"
            : r.json?.error === "not-ready"
              ? "データ管理の準備（SQLの実行）が、まだ終わっていません。"
              : r.json?.error || "アップロードできませんでした。",
        );
      } else {
        setNotice((r.json.results ?? []).map((x: any) => `${x.ok ? "○" : "×"} ${x.name}${x.message ? "：" + x.message : ""}`));
        await load();
      }
    } catch {
      setError("通信に失敗しました。");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function saveEdit() {
    if (!editing) return;
    run(() => patch(editing.id, { title: editing.title, content: editing.content }), () => setEditing(null));
  }

  const input = "w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-coral";
  const btn = "rounded-lg bg-coral px-3 py-1.5 text-sm font-semibold text-white hover:bg-coral-dark disabled:opacity-60";
  const ghost = "rounded-lg border border-black/10 px-2.5 py-1 text-xs text-ink-soft hover:bg-black/5 disabled:opacity-60";

  function renderTextItem(i: Item, max: number) {
    if (editing?.id === i.id) {
      return (
        <div key={i.id} className="space-y-2 rounded-xl border border-coral/40 p-3">
          {i.kind === "instruction" && (
            <input className={input} value={editing.title} maxLength={80} onChange={(e) => setEditing({ ...editing, title: e.target.value })} placeholder="タイトル（任意）" />
          )}
          <textarea className={input} rows={12} maxLength={max} value={editing.content} onChange={(e) => setEditing({ ...editing, content: e.target.value })} />
          <p className="text-right text-xs text-ink-soft">{editing.content.length.toLocaleString()} / {max.toLocaleString()}文字</p>
          <div className="flex gap-2">
            <button className={btn} disabled={busy} onClick={saveEdit}>保存</button>
            <button className={ghost} onClick={() => setEditing(null)}>やめる</button>
          </div>
        </div>
      );
    }
    const isOpen = !!open[i.id];
    return (
      <div key={i.id} className="rounded-xl border border-black/5">
        <div className="flex items-center gap-2 p-3">
          <button
            type="button"
            onClick={() => setOpen({ ...open, [i.id]: !isOpen })}
            aria-expanded={isOpen}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            <ChevronDown size={16} className={`shrink-0 text-ink-soft transition-transform ${isOpen ? "rotate-180" : ""}`} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-ink">{i.title || preview(i)}</span>
              {i.title && !isOpen && <span className="block truncate text-xs text-ink-soft">{preview(i)}</span>}
            </span>
            <span className="shrink-0 text-xs text-ink-soft">{i.content.length.toLocaleString()}文字</span>
          </button>
          <Toggle on={i.enabled} label="チャットに反映" onChange={(v) => run(() => patch(i.id, { enabled: v }))} />
          <button className={ghost} onClick={() => { setOpen({ ...open, [i.id]: true }); setEditing({ id: i.id, title: i.title, content: i.content }); }} aria-label="編集"><Pencil size={13} /></button>
          <button className={ghost} onClick={() => confirmDelete(i.title || i.content.slice(0, 16), i.id)} aria-label="削除"><Trash2 size={13} /></button>
        </div>
        {isOpen && (
          <p className="max-h-96 overflow-y-auto whitespace-pre-wrap break-words border-t border-black/5 p-3 text-sm text-ink-soft">{i.content}</p>
        )}
      </div>
    );
  }

  function renderFile(f: Item) {
    return (
      <div key={f.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-black/5 p-3">
        <FileText size={16} className="shrink-0 text-ink-soft" />
        <div className="min-w-0 flex-1">
          <p className="break-all text-sm font-semibold text-ink">{f.title}</p>
          <p className="text-xs text-ink-soft">{f.size.toLocaleString()}文字</p>
        </div>
        <select
          className="rounded-lg border border-black/10 bg-white px-2 py-1 text-xs text-ink"
          value={f.folder_id ?? ""}
          onChange={(e) => run(() => patch(f.id, { folder_id: e.target.value || null }))}
          aria-label="フォルダ"
        >
          <option value="">フォルダなし</option>
          {folders.map((fo) => (
            <option key={fo.id} value={fo.id}>{fo.title}</option>
          ))}
        </select>
        <Toggle on={f.enabled} label="チャットに反映" onChange={(v) => run(() => patch(f.id, { enabled: v }))} />
        <button className={ghost} onClick={() => confirmDelete(f.title, f.id)} aria-label="削除"><Trash2 size={13} /></button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6">
      <div>
        <h1 className="text-xl font-bold text-ink">データ管理（園の情報）</h1>
        <p className="mt-1 text-sm text-ink-soft">
          ここに登録した内容は、<b>この園（このアカウント）のチャットだけ</b>に反映されます。他の園には見えません。
          個人情報（園児の氏名など）は、登録しないでください。
        </p>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice.length > 0 && (
        <ul className="space-y-1 rounded-xl bg-white p-3 text-xs text-ink-soft shadow-sm">
          {notice.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}

      {ready === false && (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          データ管理の準備（データベースの設定）が、まだ終わっていません。管理者に連絡してください。
        </p>
      )}

      {ready !== false && (
        <>
          <Section icon={ScrollText} title="指示" count={`${instructions.length}件`} hint="園のきまり・前提を、文章で登録します（例：園児数、立地、避難のルール、答え方の希望）。毎回のチャットに渡されます。">
            {instructions.map((i) => renderTextItem(i, INSTRUCTION_MAX))}
            <div className="space-y-2 rounded-xl bg-[#F7F8F9] p-3">
              <input className={input} value={insTitle} maxLength={80} onChange={(e) => setInsTitle(e.target.value)} placeholder="タイトル（任意）　例：園の基本情報" />
              <textarea className={input} rows={6} maxLength={INSTRUCTION_MAX} value={insText} onChange={(e) => setInsText(e.target.value)} placeholder="例：当園は海から500m。0〜5歳児80名。避難先は第二公園。" />
              <p className="text-right text-xs text-ink-soft">{insText.length.toLocaleString()} / {INSTRUCTION_MAX.toLocaleString()}文字</p>
              <button className={btn} disabled={busy || !insText.trim()} onClick={() => run(() => post({ kind: "instruction", title: insTitle, content: insText }), () => { setInsTitle(""); setInsText(""); })}>
                <Plus size={14} className="mr-1 inline" />指示を追加
              </button>
            </div>
          </Section>

          <Section icon={FileText} title="ファイル" count={`${files.length}件`} hint="避難計画書・マニュアルなどを登録すると、チャットが内容を参考にします。txt・md・csv・docx・pdf（1つ4MBまで。画像だけのPDFは読めません）。">
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#F7F8F9] p-3">
              <select className="rounded-lg border border-black/10 bg-white px-2 py-1.5 text-sm text-ink" value={uploadFolder} onChange={(e) => setUploadFolder(e.target.value)} aria-label="保存先のフォルダ">
                <option value="">フォルダなし</option>
                {folders.map((fo) => (
                  <option key={fo.id} value={fo.id}>{fo.title}</option>
                ))}
              </select>
              <input ref={fileRef} type="file" multiple accept=".txt,.md,.csv,.docx,.pdf" className="hidden" onChange={(e) => upload(e.target.files)} />
              <button className={btn} disabled={busy} onClick={() => fileRef.current?.click()}>
                <Upload size={14} className="mr-1 inline" />{busy ? "処理中…" : "ファイルを追加"}
              </button>
            </div>
            {folders.map((fo) => {
              const inFolder = files.filter((f) => f.folder_id === fo.id);
              return (
                <div key={fo.id} className="space-y-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft"><Folder size={13} />{fo.title}（{inFolder.length}）</p>
                  {inFolder.map(renderFile)}
                </div>
              );
            })}
            {files.filter((f) => !f.folder_id).length > 0 && (
              <div className="space-y-2">
                {folders.length > 0 && <p className="text-xs font-semibold text-ink-soft">フォルダなし</p>}
                {files.filter((f) => !f.folder_id).map(renderFile)}
              </div>
            )}
            {files.length === 0 && <p className="text-xs text-ink-soft">まだファイルはありません。</p>}
          </Section>

          <Section icon={Brain} title="メモリ" count={`${memories.length}件`} hint="覚えておいてほしいことを、短く1件ずつ登録します（例：「保護者への文章は、やさしい言葉で」）。自動では覚えません。">
            {memories.map((m) => renderTextItem(m, MEMORY_MAX))}
            <div className="flex items-start gap-2 rounded-xl bg-[#F7F8F9] p-3">
              <textarea className={input} rows={2} value={memText} maxLength={MEMORY_MAX} onChange={(e) => setMemText(e.target.value)} placeholder="覚えておくこと" />
              <button className={`${btn} shrink-0`} disabled={busy || !memText.trim()} onClick={() => run(() => post({ kind: "memory", content: memText }), () => setMemText(""))}>
                追加
              </button>
            </div>
          </Section>

          <Section icon={Folder} title="フォルダ" count={`${folders.length}件`} hint="ファイルを整理するための入れ物です。フォルダを消しても、中のファイルは消えません（「フォルダなし」に戻ります）。">
            {folders.map((fo) => (
              <div key={fo.id} className="flex items-center gap-3 rounded-xl border border-black/5 p-3">
                <Folder size={16} className="shrink-0 text-ink-soft" />
                <span className="min-w-0 flex-1 break-all text-sm font-semibold text-ink">{fo.title}</span>
                <button
                  className={ghost}
                  onClick={() => {
                    const n = window.prompt("フォルダの名前", fo.title);
                    if (n && n.trim()) run(() => patch(fo.id, { title: n }));
                  }}
                  aria-label="名前を変更"
                >
                  <Pencil size={13} />
                </button>
                <button className={ghost} onClick={() => confirmDelete(fo.title, fo.id)} aria-label="削除"><Trash2 size={13} /></button>
              </div>
            ))}
            <div className="flex gap-2 rounded-xl bg-[#F7F8F9] p-3">
              <input className={input} value={folderName} maxLength={80} onChange={(e) => setFolderName(e.target.value)} placeholder="フォルダの名前　例：避難計画" />
              <button className={`${btn} shrink-0`} disabled={busy || !folderName.trim()} onClick={() => run(() => post({ kind: "folder", title: folderName }), () => setFolderName(""))}>
                作成
              </button>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}
