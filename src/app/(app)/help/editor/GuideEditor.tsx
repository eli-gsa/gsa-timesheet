"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Modal from "@/components/Modal";
import { useConfirm } from "@/components/Toast";
import {
  deleteGuideImage,
  getGuideHistory,
  moveGuideImage,
  resetGuideItem,
  restoreGuideEdit,
  saveGuideEdit,
  updateImageCaption,
  type HistoryRow,
} from "@/lib/actions/guide";
import { EDIT_LIMITS, editOf, type ItemEdit } from "@/lib/guide/edits";
import type { Callout, GuideId, GuideItem } from "@/lib/guide/types";
import Annotator from "./Annotator";

// The in-app guide editor (admins only). Three tabs for one task:
//   Text         the task's words, in a form (no code to touch)
//   Screenshots  add (choose a file, paste, or drop), mark up, caption, reorder, delete
//   History      every earlier version, with who and when and a Restore button
// Edits go live as soon as they are saved; nothing is ever overwritten.

type Tab = "text" | "shots" | "history";

const FIELD = "w-full rounded-md border border-[#d8d6ce] bg-white px-2.5 py-1.5 text-[13px] leading-snug focus:border-[#2a78d6] focus:outline-none";
const LABEL = "mb-1 block text-[11.5px] font-bold uppercase tracking-wide text-[#6b6963]";
const SMALLBTN = "rounded-md border border-[#d8d6ce] bg-white px-2 py-0.5 text-[12px] hover:bg-[#f3f2ee] disabled:opacity-40";

// Wraps the selected text of the focused box in **bold** (button and menu names).
function toggleBold() {
  const el = document.activeElement;
  if (!(el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) || el.dataset.rich !== "1") return;
  const { selectionStart: a, selectionEnd: b, value } = el;
  if (a === null || b === null || a === b) return;
  const sel = value.slice(a, b);
  const wrapped = sel.startsWith("**") && sel.endsWith("**") && sel.length > 4 ? sel.slice(2, -2) : `**${sel}**`;
  const next = value.slice(0, a) + wrapped + value.slice(b);
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, next); // lets React see the change
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.setSelectionRange(a, a + wrapped.length);
}

function BoldBar() {
  return (
    <div className="mb-3 flex items-center gap-2 rounded-md border border-[#e7e6df] bg-[#f6f5f1] px-2.5 py-1.5 text-[12px] text-[#52514e]">
      <button
        type="button"
        // keep the selection in the text box while clicking
        onMouseDown={(e) => {
          e.preventDefault();
          toggleBold();
        }}
        className="rounded border border-[#d8d6ce] bg-white px-2.5 py-0.5 font-bold text-[#0b0b0b] hover:bg-[#f3f2ee]"
        title="Select text in a box below, then click to make it bold"
      >
        B
      </button>
      <span>Select a button or menu name in any box below and click <b>B</b>: bold marks names exactly as they appear on screen.</span>
    </div>
  );
}

function Lines({
  label,
  hint,
  items,
  onChange,
  max,
  rows = 2,
  addLabel,
  numbered,
}: {
  label: string;
  hint?: string;
  items: string[];
  onChange: (v: string[]) => void;
  max: number;
  rows?: number;
  addLabel: string;
  numbered?: boolean;
}) {
  const set = (i: number, v: string) => onChange(items.map((x, k) => (k === i ? v : x)));
  const swap = (i: number, j: number) => {
    const n = [...items];
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
  };
  return (
    <div>
      <span className={LABEL}>{label}</span>
      {hint && <p className="mb-1.5 text-[12px] text-[#6b6963]">{hint}</p>}
      <div className="flex flex-col gap-2">
        {items.map((t, i) => (
          <div key={i} className="flex items-start gap-2">
            {numbered && <span className="mt-2 w-5 shrink-0 text-right text-[12px] font-semibold text-[#2570c8]">{i + 1}.</span>}
            <textarea data-rich="1" value={t} rows={rows} onChange={(e) => set(i, e.target.value)} className={`${FIELD} flex-1`} />
            <div className="flex flex-col gap-1">
              <button type="button" className={SMALLBTN} disabled={i === 0} onClick={() => swap(i, i - 1)} aria-label="Move up">
                ↑
              </button>
              <button type="button" className={SMALLBTN} disabled={i === items.length - 1} onClick={() => swap(i, i + 1)} aria-label="Move down">
                ↓
              </button>
              <button type="button" className={SMALLBTN} onClick={() => onChange(items.filter((_, k) => k !== i))} aria-label="Remove">
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        disabled={items.length >= max}
        onClick={() => onChange([...items, ""])}
        className="btn btn-sm mt-2 border-dashed text-[#2570c8] hover:bg-[#f3f8fe]"
      >
        + {addLabel}
      </button>
    </div>
  );
}

export default function GuideEditor({
  guide,
  item,
  onClose,
  onChanged,
}: {
  guide: GuideId;
  item: GuideItem;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [tab, setTab] = useState<Tab>("text");
  const initial = useMemo(() => editOf(item), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [form, setForm] = useState<ItemEdit>(initial);
  const [markNew, setMarkNew] = useState(false);
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const confirm = useConfirm();
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  const patch = (p: Partial<ItemEdit>) => setForm((f) => ({ ...f, ...p }));

  function save() {
    setError(null);
    start(async () => {
      try {
        await saveGuideEdit({ guide, itemId: item.id, content: form, markNew, note });
        onChanged();
        onClose();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't save.");
      }
    });
  }
  async function reset() {
    if (
      !(await confirm({
        title: "Go back to the original text?",
        message: "This returns to the original text that ships with the app. Your edits stay in History, so you can restore them.",
        confirmLabel: "Go back to original",
      }))
    )
      return;
    setError(null);
    start(async () => {
      try {
        await resetGuideItem(guide, item.id);
        onChanged();
        onClose();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't reset.");
      }
    });
  }
  async function close() {
    if (
      tab === "text" &&
      dirty &&
      !(await confirm({
        title: "Close without saving?",
        message: "Your changes to this task have not been saved.",
        confirmLabel: "Close without saving",
        cancelLabel: "Keep editing",
        danger: true,
      }))
    )
      return;
    onClose();
  }

  return (
    <Modal title={`Edit: ${item.title}`} subtitle={`${guide === "agent" ? "Agent" : "Admin"} guide · ${item.num || item.id}. Changes go live as soon as you save.`} onClose={close} maxWidth={860}>
      <div className="mb-3 flex gap-1 border-b border-[#e7e6df]">
        {(
          [
            ["text", "Text"],
            ["shots", `Screenshots${item.images?.length ? ` (${item.images.length})` : ""}`],
            ["history", "History"],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`-mb-px border-b-2 px-3 py-1.5 text-[13px] ${
              tab === id ? "border-[#2a78d6] font-semibold text-[#1f3a5f]" : "border-transparent text-[#52514e] hover:text-[#0b0b0b]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="max-h-[68vh] overflow-y-auto pr-1">
        {tab === "text" && (
          <div className="flex flex-col gap-4 text-[13px]">
            <BoldBar />
            <div>
              <label className={LABEL} htmlFor="ge-title">
                Title
              </label>
              <input id="ge-title" data-rich="1" className={FIELD} value={form.title} maxLength={EDIT_LIMITS.title} onChange={(e) => patch({ title: e.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL} htmlFor="ge-where">
                  Where in the app
                </label>
                <input id="ge-where" className={FIELD} value={form.where} maxLength={EDIT_LIMITS.where} onChange={(e) => patch({ where: e.target.value })} />
              </div>
              <div>
                <label className={LABEL} htmlFor="ge-summary">
                  One-line summary
                </label>
                <input id="ge-summary" data-rich="1" className={FIELD} value={form.summary} maxLength={EDIT_LIMITS.summary} onChange={(e) => patch({ summary: e.target.value })} />
              </div>
            </div>
            <Lines label="Steps (detailed)" items={form.steps} onChange={(v) => patch({ steps: v })} max={EDIT_LIMITS.steps} addLabel="Add a step" numbered />
            {guide === "admin" && (
              <Lines
                label="Short steps (Simple edition)"
                hint="Used by the Simple edition of the Admin guide. Leave empty to show the detailed steps there too."
                items={form.simple}
                onChange={(v) => patch({ simple: v })}
                max={EDIT_LIMITS.steps}
                rows={1}
                addLabel="Add a short step"
                numbered
              />
            )}
            <div>
              <label className={LABEL} htmlFor="ge-see">
                What you should see
              </label>
              <textarea id="ge-see" data-rich="1" rows={2} className={FIELD} value={form.see} onChange={(e) => patch({ see: e.target.value })} />
            </div>
            <Lines label="Common mistakes" items={form.mistakes} onChange={(v) => patch({ mistakes: v })} max={EDIT_LIMITS.mistakes} addLabel="Add a mistake" />
            <div>
              <span className={LABEL}>Tips, notes and warnings</span>
              <div className="flex flex-col gap-2">
                {form.callouts.map((c, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <select
                      value={c.kind}
                      onChange={(e) => patch({ callouts: form.callouts.map((x, k) => (k === i ? { ...x, kind: e.target.value as Callout["kind"] } : x)) })}
                      className="input input-sm"
                    >
                      <option value="tip">Tip</option>
                      <option value="note">Note</option>
                      <option value="warning">Warning</option>
                    </select>
                    <textarea
                      data-rich="1"
                      rows={2}
                      value={c.text}
                      onChange={(e) => patch({ callouts: form.callouts.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)) })}
                      className={`${FIELD} flex-1`}
                    />
                    <button type="button" className={SMALLBTN} onClick={() => patch({ callouts: form.callouts.filter((_, k) => k !== i) })} aria-label="Remove">
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                disabled={form.callouts.length >= EDIT_LIMITS.callouts}
                onClick={() => patch({ callouts: [...form.callouts, { kind: "tip", text: "" }] })}
                className="btn btn-sm mt-2 border-dashed text-[#2570c8] hover:bg-[#f3f8fe]"
              >
                + Add a callout
              </button>
            </div>

            <div className="rounded-md border border-[#e7e6df] bg-[#faf9f6] px-3 py-2.5">
              <label className="flex items-center gap-2 text-[13px]">
                <input type="checkbox" checked={markNew} onChange={(e) => setMarkNew(e.target.checked)} />
                Mark as new (adds a line to What&apos;s new and a New badge for a few weeks)
              </label>
              {markNew && (
                <input
                  className={`${FIELD} mt-2`}
                  placeholder="One line for What's new, for example: Added the steps for exporting invoices"
                  value={note}
                  maxLength={300}
                  onChange={(e) => setNote(e.target.value)}
                />
              )}
            </div>
            <p className="text-[12px] text-[#6b6963]">
              A task you edit here is shown exactly as you write it, in every language. Its built-in translations are no longer used for that task.
            </p>
          </div>
        )}

        {tab === "shots" && <Shots guide={guide} item={item} onChanged={onChanged} />}
        {tab === "history" && <History guide={guide} itemId={item.id} onChanged={onChanged} onClose={onClose} />}
      </div>

      {error && <p className="mt-3 text-[12.5px] text-[#b3261e]">{error}</p>}
      {tab === "text" && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#efeee9] pt-3">
          <button
            onClick={save}
            disabled={pending || !dirty}
            className="btn btn-primary"
          >
            {pending ? "Saving…" : "Save changes"}
          </button>
          <button onClick={close} disabled={pending} className="btn">
            Cancel
          </button>
          {item.edited && (
            <button onClick={reset} disabled={pending} className="btn btn-sm ml-auto text-[#b3261e] hover:bg-[#fdf3f2]">
              Reset to original text
            </button>
          )}
        </div>
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------------------

function Shots({ guide, item, onChanged }: { guide: GuideId; item: GuideItem; onChanged: () => void }) {
  const [source, setSource] = useState<Blob | null>(null);
  const [caption, setCaption] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const images = item.images ?? [];

  const take = useCallback((f: Blob | null | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setError("That isn't a picture. Choose a PNG or JPEG screenshot.");
      return;
    }
    setError(null);
    setCaption("");
    setSource(f);
  }, []);

  // Paste a screenshot straight from the clipboard (Ctrl+V / Cmd+V).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = Array.from(e.clipboardData?.files ?? []).find((x) => x.type.startsWith("image/"));
      if (f) {
        e.preventDefault();
        take(f);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [take]);

  async function upload(res: { blob: Blob; mime: string }) {
    setSaving(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("guide", guide);
      fd.set("itemId", item.id);
      fd.set("caption", caption);
      fd.set("file", new File([res.blob], res.mime === "image/png" ? "screenshot.png" : "screenshot.jpg", { type: res.mime }));
      const r = await fetch("/help/image", { method: "POST", body: fd });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) throw new Error(j.error || "Couldn't save the screenshot.");
      setSource(null);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the screenshot.");
    } finally {
      setSaving(false);
    }
  }

  if (source) {
    return (
      <div className="flex flex-col gap-3">
        <Annotator source={source} busy={saving} onCancel={() => setSource(null)} onDone={upload} />
        <div>
          <label className={LABEL} htmlFor="shot-caption">
            Caption (shown under the screenshot)
          </label>
          <input
            id="shot-caption"
            className={FIELD}
            value={caption}
            maxLength={300}
            placeholder="For example: 1 is the Lead bonus tab, 2 is the Currency box"
            onChange={(e) => setCaption(e.target.value)}
          />
        </div>
        {error && <p className="text-[12.5px] text-[#b3261e]">{error}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 text-[13px]">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          take(e.dataTransfer.files?.[0]);
        }}
        className={`flex flex-col items-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center ${drag ? "border-[#2a78d6] bg-[#f3f8fe]" : "border-[#d8d6ce] bg-[#faf9f6]"}`}
      >
        <p className="text-[13.5px] font-semibold text-[#0b0b0b]">Add a screenshot</p>
        <p className="text-[12.5px] text-[#52514e]">Paste one (Ctrl+V), drop a file here, or choose a file. You can mark it up before it is saved.</p>
        <button onClick={() => fileRef.current?.click()} className="btn btn-sm">
          Choose a file…
        </button>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => take(e.target.files?.[0])} />
        <p className="text-[11.5px] text-[#6b6963]">Up to 6 per task. Big pictures are shrunk automatically to fit 2 MB. Hide real names, emails and amounts with the Blur tool.</p>
      </div>
      {error && <p className="text-[12.5px] text-[#b3261e]">{error}</p>}

      {images.length === 0 ? (
        <p className="text-[12.5px] text-[#6b6963]">No screenshots on this task yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {images.map((im, i) => im.builtin ? (
            <li key={im.id} className="flex gap-3 rounded-lg border border-[#e7e6df] bg-[#faf9f5] p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/help/image/${im.id}`} alt="" className="h-24 w-36 shrink-0 rounded-md border border-[#e7e6df] object-cover object-top" />
              <div className="flex flex-1 flex-col gap-1">
                <p className="text-[12.5px] text-[#2b2a27]">{im.caption}</p>
                <p className="text-[11.5px] text-[#6b6963]">Built-in screenshot: it comes with the app and can&apos;t be changed or removed here.</p>
              </div>
            </li>
          ) : (
            <li key={im.id} className="flex gap-3 rounded-lg border border-[#e7e6df] bg-white p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/help/image/${im.id}`} alt="" className="h-24 w-36 shrink-0 rounded-md border border-[#e7e6df] object-cover object-top" />
              <div className="flex flex-1 flex-col gap-2">
                <input
                  defaultValue={im.caption}
                  maxLength={300}
                  placeholder="Caption (optional)"
                  className={FIELD}
                  onBlur={(e) => {
                    const v = e.target.value.trim();
                    if (v !== im.caption)
                      start(async () => {
                        try {
                          await updateImageCaption(im.id, v);
                          onChanged();
                        } catch (x) {
                          setError(x instanceof Error ? x.message : "Couldn't save the caption.");
                        }
                      });
                  }}
                />
                <div className="flex items-center gap-1.5">
                  <button
                    className={SMALLBTN}
                    disabled={pending || i === 0 || !!images[i - 1]?.builtin}
                    onClick={() => start(async () => { await moveGuideImage(im.id, -1); onChanged(); })}
                  >
                    ↑ Earlier
                  </button>
                  <button
                    className={SMALLBTN}
                    disabled={pending || i === images.length - 1}
                    onClick={() => start(async () => { await moveGuideImage(im.id, 1); onChanged(); })}
                  >
                    ↓ Later
                  </button>
                  <DeleteShot disabled={pending} onConfirm={() => start(async () => { await deleteGuideImage(im.id); onChanged(); })} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DeleteShot({ onConfirm, disabled }: { onConfirm: () => void; disabled: boolean }) {
  const [sure, setSure] = useState(false);
  if (!sure)
    return (
      <button className={`${SMALLBTN} ml-auto text-[#b3261e]`} disabled={disabled} onClick={() => setSure(true)}>
        Delete
      </button>
    );
  return (
    <span className="ml-auto flex items-center gap-1.5 text-[12px]">
      Delete this screenshot for good?
      <button className={`${SMALLBTN} border-[#b3261e] text-[#b3261e]`} disabled={disabled} onClick={onConfirm}>
        Yes, delete
      </button>
      <button className={SMALLBTN} onClick={() => setSure(false)}>
        Keep
      </button>
    </span>
  );
}

// ---------------------------------------------------------------------------

const ACTION_LABEL: Record<HistoryRow["action"], string> = { edit: "Edited", restore: "Restored an earlier version", reset: "Reset to the original text" };

function History({ guide, itemId, onChanged, onClose }: { guide: GuideId; itemId: string; onChanged: () => void; onClose: () => void }) {
  const [rows, setRows] = useState<HistoryRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const confirm = useConfirm();

  useEffect(() => {
    let live = true;
    getGuideHistory(guide, itemId)
      .then((r) => live && setRows(r))
      .catch((e) => live && setError(e instanceof Error ? e.message : "Couldn't load the history."));
    return () => {
      live = false;
    };
  }, [guide, itemId]);

  if (error) return <p className="text-[12.5px] text-[#b3261e]">{error}</p>;
  if (!rows) return <p className="text-[12.5px] text-[#6b6963]">Loading…</p>;
  if (rows.length === 0)
    return <p className="text-[12.5px] text-[#6b6963]">No edits yet. This task still shows the original text that ships with the app.</p>;

  return (
    <ul className="flex flex-col gap-2">
      {rows.map((r) => (
        <li key={r.id} className="flex items-start gap-3 rounded-lg border border-[#e7e6df] bg-white px-3 py-2 text-[12.5px]">
          <div className="flex-1">
            <div className="font-semibold text-[#0b0b0b]">
              {ACTION_LABEL[r.action]}
              {r.current && <span className="ml-2 rounded bg-[#e8f0fb] px-1.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[#2570c8]">Current</span>}
            </div>
            <div className="text-[#52514e]">
              {r.by} · {new Date(r.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
            </div>
            {r.changed.length > 0 && <div className="text-[#52514e]">Changed: {r.changed.join(", ")}</div>}
            {r.note && <div className="text-[#52514e]">What&apos;s new: {r.note}</div>}
          </div>
          {r.restorable && !r.current && (
            <button
              className={SMALLBTN}
              disabled={pending}
              onClick={async () => {
                if (
                  !(await confirm({
                    title: "Restore this version?",
                    message: "It becomes the live text. The current text stays in History.",
                    confirmLabel: "Restore",
                  }))
                )
                  return;
                start(async () => {
                  try {
                    await restoreGuideEdit(r.id);
                    onChanged();
                    onClose();
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Couldn't restore.");
                  }
                });
              }}
            >
              Restore this version
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
