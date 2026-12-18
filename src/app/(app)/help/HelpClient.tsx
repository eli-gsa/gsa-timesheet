"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { submitGuideFeedback } from "@/lib/actions/guide";
import { searchGuide, highlightRuns } from "@/lib/guide/search";
import { guidePdfName } from "@/lib/guide/format";
import GuideEditor from "./editor/GuideEditor";
import {
  CONTACT_LABEL,
  type Block,
  type Callout,
  type Contact,
  type Guide,
  type GuideImage,
  type GuideItem,
  type Section,
} from "@/lib/guide/types";

// **bold** in guide text = a button or menu name exactly as it appears on screen.
// `code` = something to type or a file name (developer section only).
function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*.+?\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("**") && p.endsWith("**") && p.length > 4)
          return (
            <strong key={i} className="font-semibold text-[#0b0b0b]">
              {p.slice(2, -2)}
            </strong>
          );
        if (p.startsWith("`") && p.endsWith("`") && p.length > 2)
          return (
            <code key={i} className="rounded bg-[#f1f0ec] px-1 py-0.5 font-mono text-[12px] text-[#2c2b28]">
              {p.slice(1, -1)}
            </code>
          );
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

// Tables, code and the architecture diagram used by the developer handover.
function BlockView({ b }: { b: Block }) {
  if (b.t === "p")
    return (
      <p>
        <Rich text={b.text} />
      </p>
    );
  if (b.t === "h")
    return <h4 className="mt-1 text-[12px] font-bold uppercase tracking-wide text-[#6b6963]">{b.text}</h4>;
  if (b.t === "list") {
    const Tag = b.ordered ? "ol" : "ul";
    return (
      <Tag
        className={`space-y-1.5 pl-5 ${b.ordered ? "list-decimal marker:font-semibold marker:text-[#2570c8]" : "list-disc"}`}
      >
        {b.items.map((it, i) => (
          <li key={i}>
            <Rich text={it} />
          </li>
        ))}
      </Tag>
    );
  }
  if (b.t === "code")
    return (
      <pre className="overflow-x-auto card bg-[#f6f5f1] px-3 py-2 font-mono text-[12px] leading-relaxed text-[#2c2b28]">
        {b.text}
      </pre>
    );
  if (b.t === "table") {
    const total = (b.widths ?? b.head.map(() => 1)).reduce((a, c) => a + c, 0);
    return (
      <div className="overflow-x-auto card">
        <table className="w-full border-collapse text-[12.5px]">
          <thead className="bg-[#f6f5f1]">
            <tr>
              {b.head.map((h, i) => (
                <th
                  key={i}
                  style={{ width: `${((b.widths?.[i] ?? 1) / total) * 100}%` }}
                  className="px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wide text-[#6b6963]"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {b.rows.map((r, ri) => (
              <tr key={ri} className="border-t border-[#efeee9] align-top">
                {r.map((c, ci) => (
                  <td key={ci} className="px-3 py-2">
                    <Rich text={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  // layers: stacked rows of boxes joined by captioned arrows
  return (
    <div className="flex flex-col items-center gap-0 card p-4">
      {b.layers.map((l, i) => (
        <div key={i} className="flex w-full flex-col items-center">
          {l.label && <div className="mb-1 text-[10.5px] font-bold uppercase tracking-wide text-[#6b6963]">{l.label}</div>}
          <div className="flex w-full flex-wrap justify-center gap-3">
            {l.nodes.map((n, k) => (
              <div
                key={k}
                className="min-w-[200px] max-w-[320px] flex-1 rounded-lg border border-[#b9d3f3] bg-[#eef4fc] px-3 py-2 text-center shadow-sm"
              >
                <div className="text-[13px] font-semibold text-[#1f3a5f]">{n.title}</div>
                {n.sub && <div className="mt-0.5 text-[11.5px] text-[#52514e]">{n.sub}</div>}
              </div>
            ))}
          </div>
          {i < b.layers.length - 1 && (
            <div className="my-1.5 flex flex-col items-center text-[11.5px] text-[#6b6963]">
              <span aria-hidden className="text-[16px] leading-none text-[#2570c8]">
                ↓
              </span>
              <span>{b.links[i]}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

const CALLOUT_STYLE: Record<Callout["kind"], { box: string; label: string; name: string }> = {
  tip: { box: "border-[#b8dfc6] bg-[#eef8f1]", label: "text-[#1d7a45]", name: "Tip" },
  note: { box: "border-[#b9d3f3] bg-[#eef4fc]", label: "text-[#2570c8]", name: "Note" },
  warning: { box: "border-[#f0c9a0] bg-[#fdf3e7]", label: "text-[#b25e09]", name: "Warning" },
};

function CalloutBox({ c }: { c: Callout }) {
  const s = CALLOUT_STYLE[c.kind];
  return (
    <div className={`rounded-md border px-3 py-2 text-[13px] leading-relaxed ${s.box}`}>
      <span className={`mr-1.5 text-[11px] font-bold uppercase tracking-wide ${s.label}`}>{s.name}</span>
      <Rich text={c.text} />
    </div>
  );
}

function Feedback({ guide, item }: { guide: Guide["id"]; item: GuideItem }) {
  const [state, setState] = useState<"idle" | "no" | "sending" | "sent" | "error">("idle");
  const [comment, setComment] = useState("");

  async function send(helpful: boolean, text?: string) {
    setState("sending");
    try {
      await submitGuideFeedback({ guide, itemId: item.id, itemTitle: item.title, helpful, comment: text });
      setState("sent");
    } catch {
      setState("error");
    }
  }

  if (state === "sent") return <p className="text-[12.5px] text-[#1d7a45]">Thanks, that helps us improve this guide.</p>;

  return (
    <div className="text-[12.5px] text-[#52514e]">
      {(state === "idle" || state === "error") && (
        <div className="flex items-center gap-2">
          <span>Was this helpful?</span>
          <button
            onClick={() => send(true)}
            className="btn btn-sm"
          >
            Yes
          </button>
          <button
            onClick={() => setState("no")}
            className="btn btn-sm"
          >
            No
          </button>
          {state === "error" && <span className="text-[#b3261e]">Couldn&apos;t save that. Please try again.</span>}
        </div>
      )}
      {(state === "no" || state === "sending") && (
        <div className="flex flex-col gap-2 max-w-md">
          <label htmlFor={`fb-${item.id}`}>What was missing or unclear? (optional)</label>
          <textarea
            id={`fb-${item.id}`}
            value={comment}
            maxLength={1000}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            className="input"
          />
          <div className="flex gap-2">
            <button
              disabled={state === "sending"}
              onClick={() => send(false, comment)}
              className="btn btn-primary btn-sm"
            >
              {state === "sending" ? "Sending..." : "Send"}
            </button>
            <button
              disabled={state === "sending"}
              onClick={() => setState("idle")}
              className="btn btn-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// A screenshot: half width, rounded frame, soft shadow, caption below. Numbers drawn
// on the picture (markers) are explained in the caption.
function Figure({ im }: { im: GuideImage }) {
  return (
    <figure className={`w-full ${im.w < 700 ? "sm:w-1/2" : ""}`} style={{ maxWidth: im.w }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/help/image/${im.id}`}
        alt={im.caption || "Screenshot"}
        width={im.w}
        height={im.h}
        loading="lazy"
        className="h-auto w-full rounded-xl border border-[#d9d8d0] shadow-[0_4px_14px_rgba(11,11,11,0.12)]"
      />
      {im.caption && <figcaption className="mt-2 text-[12px] leading-snug text-[#52514e]">{im.caption}</figcaption>}
    </figure>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`shrink-0 text-[#6b6963] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

// Shared look for the big collapsible headings: a quiet hairline, no heavy rule.
const SECTION_BTN =
  "group flex w-full items-center justify-between gap-3 border-b border-[#e7e6df] py-2.5 text-left transition-colors hover:border-[#c9c7bf]";

function ItemCard({
  item,
  guide,
  open,
  onToggle,
  isNew,
  onEdit,
}: {
  item: GuideItem;
  guide: Guide["id"];
  open: boolean;
  onToggle: () => void;
  isNew: boolean;
  onEdit?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  function copyLink() {
    const url = `${window.location.origin}/help#${item.id}`;
    void navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }
  return (
    <div id={item.id} className="scroll-mt-4 card">
      <button
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-[#faf9f6]"
      >
        <span className="flex-1 text-[14.5px] font-semibold text-[#0b0b0b]">{item.title}</span>
        {isNew && (
          <span className="rounded bg-[#2a78d6] px-1.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-white">
            New
          </span>
        )}
        <Chevron open={open} />
      </button>
      {open && (
        <div className="flex flex-col gap-3 border-t border-[#efeee9] px-4 py-4 text-[13.5px] leading-relaxed text-[#2c2b28]">
          <p className="text-[#52514e]">
            <Rich text={item.summary} />
          </p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[12.5px]">
            <dt className="font-semibold text-[#6b6963]">Who</dt>
            <dd>{item.who}</dd>
            <dt className="font-semibold text-[#6b6963]">Where</dt>
            <dd>{item.where}</dd>
          </dl>
          {(item.intro ?? []).map((p, i) => (
            <p key={i}>
              <Rich text={p} />
            </p>
          ))}
          {item.steps.length > 0 && (
            <div>
              <h4 className="mb-1 text-[12px] font-bold uppercase tracking-wide text-[#6b6963]">Steps</h4>
              <ol className="list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-[#2570c8]">
                {item.steps.map((s, i) => (
                  <li key={i}>
                    <Rich text={s} />
                  </li>
                ))}
              </ol>
            </div>
          )}
          {(item.images ?? []).map((im) => (
            <Figure key={im.id} im={im} />
          ))}
          {(item.blocks ?? []).map((b, i) => (
            <BlockView key={i} b={b} />
          ))}
          {item.see && (
            <div>
              <h4 className="mb-1 text-[12px] font-bold uppercase tracking-wide text-[#6b6963]">What you should see</h4>
              <p>
                <Rich text={item.see} />
              </p>
            </div>
          )}
          {item.mistakes && item.mistakes.length > 0 && (
            <div>
              <h4 className="mb-1 text-[12px] font-bold uppercase tracking-wide text-[#6b6963]">Common mistakes</h4>
              <ul className="list-disc space-y-1 pl-5">
                {item.mistakes.map((m, i) => (
                  <li key={i}>
                    <Rich text={m} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          {(item.callouts ?? []).map((c, i) => (
            <CalloutBox key={i} c={c} />
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#efeee9] pt-3">
            <Feedback guide={guide} item={item} />
            <div className="flex items-center gap-3">
              {onEdit && (
                <button
                  onClick={onEdit}
                  className="btn btn-sm"
                >
                  Edit this task
                </button>
              )}
              <button onClick={copyLink} className="text-[12.5px] text-[#2570c8] hover:underline">
                {copied ? "Link copied" : "Copy link to this task"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const NEW_DAYS = 45;
function isRecent(iso?: string) {
  if (!iso) return false;
  const t = Date.parse(iso);
  return !Number.isNaN(t) && Date.now() - t < NEW_DAYS * 86400000;
}

function fmtDate(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

// Which contact handles which kind of problem.
const CONTACT_FOR: Record<Contact["contact_role"], string> = {
  head_admin: "Admin and scheduling questions: hours, assigned weeks, campaigns and timesheet corrections.",
  head_technical: "Technical problems: the app not loading, errors, or something that looks broken.",
};

function GuideView({
  guide,
  contacts,
  pdfName,
  downloadUrl,
  headerExtra,
  editGuide,
  openId,
}: {
  guide: Guide;
  contacts: Contact[];
  pdfName: string;
  downloadUrl: string;
  headerExtra?: React.ReactNode;
  // Admins only: the full-text version of this guide, so tasks can be edited from any edition.
  editGuide?: Guide;
  // From a "?" button (?open=<id>): the task or section to expand on arrival.
  openId?: string | null;
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const editingItem = useMemo(() => {
    if (!editGuide || !editingId) return null;
    for (const s of editGuide.sections) {
      for (const it of [...(s.items ?? []), ...(s.groups ?? []).flatMap((g) => g.items)]) if (it.id === editingId) return it;
    }
    return null;
  }, [editGuide, editingId]);
  const sectionItems = useCallback(
    (s: Section): GuideItem[] => [...(s.items ?? []), ...(s.groups ?? []).flatMap((g) => g.items)],
    []
  );

  const [openSections, setOpenSections] = useState<Set<string>>(
    () => new Set(guide.sections.filter((s) => s.defaultOpen).map((s) => s.id))
  );
  const [openItems, setOpenItems] = useState<Set<string>>(() => new Set());
  const [aboutOpen, setAboutOpen] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [focus, setFocus] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [dlError, setDlError] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const itemSection = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of guide.sections) for (const it of sectionItems(s)) m.set(it.id, s.id);
    return m;
  }, [guide, sectionItems]);

  const hits = useMemo(() => searchGuide(guide, query, 8), [guide, query]);
  const showDropdown = focus && query.trim().length > 0;

  const goTo = useCallback(
    (id: string) => {
      const sec = itemSection.get(id);
      if (sec) {
        setOpenSections((p) => new Set(p).add(sec));
        setOpenItems((p) => new Set(p).add(id));
      } else {
        setOpenSections((p) => new Set(p).add(id));
      }
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
      if (typeof window !== "undefined" && window.location.hash !== `#${id}`) {
        window.history.replaceState(null, "", `#${id}`);
      }
    },
    [itemSection]
  );

  // Open whatever a shared link or a "?" button points to.
  useEffect(() => {
    const run = () => {
      const id = openId || decodeURIComponent(window.location.hash.replace(/^#/, ""));
      if (id) goTo(id);
    };
    run();
    window.addEventListener("hashchange", run);
    return () => window.removeEventListener("hashchange", run);
  }, [goTo, openId]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setFocus(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  function toggleSection(id: string) {
    setOpenSections((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }
  function toggleItem(id: string) {
    setOpenItems((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }
  function expandAll() {
    setOpenSections(new Set(guide.sections.map((s) => s.id)));
    setOpenItems(new Set(guide.sections.flatMap(sectionItems).map((i) => i.id)));
  }
  function collapseAll() {
    setOpenSections(new Set());
    setOpenItems(new Set());
  }

  function onKey(e: React.KeyboardEvent) {
    if (!showDropdown) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, hits.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === "Enter" && hits[cursor]) {
      e.preventDefault();
      goTo(hits[cursor].item.id);
      setFocus(false);
    } else if (e.key === "Escape") {
      setFocus(false);
    }
  }

  async function download() {
    setDownloading(true);
    setDlError(null);
    try {
      const res = await fetch(downloadUrl);
      if (!res.ok) {
        setDlError((await res.text()) || "Download failed");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = pdfName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      setDlError("Download failed");
    } finally {
      setDownloading(false);
    }
  }

  // Task list: tasks, troubleshooting and rules, grouped under their headings.
  const contents = guide.sections.filter((s) => s.kind === "task" || s.kind === "trouble" || s.kind === "rules" || s.kind === "developer");
  const taskCount = guide.sections.filter((s) => s.kind === "task").flatMap(sectionItems).length;

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-6 pb-16">
      <header>
        <h2 className="page-title">{guide.title}</h2>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px] text-[#52514e]">
          {headerExtra}
          <button onClick={download} disabled={downloading} className="btn btn-primary btn-sm">
            {downloading ? "Preparing..." : "Download PDF"}
          </button>
          {dlError && <span className="text-[12px] text-[#b3261e]">{dlError}</span>}
        </div>
      </header>

      <div ref={boxRef} className="relative">
        <svg
          viewBox="0 0 24 24"
          width="17"
          height="17"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b6963]"
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="m20 20-4-4" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setCursor(0);
          }}
          onFocus={() => setFocus(true)}
          onKeyDown={onKey}
          aria-label="Search this guide"
          className="input w-full !rounded-xl !py-2.5 !pl-10 !pr-4 !text-[14px] shadow-sm"
        />
        {showDropdown && (
          <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-[420px] overflow-y-auto card shadow-lg">
            {hits.length === 0 ? (
              <p className="px-4 py-3 text-[13px] text-[#52514e]">
                Nothing found for &ldquo;{query.trim()}&rdquo;. Try a different word, or see Who to contact.
              </p>
            ) : (
              hits.map((h, i) => (
                <button
                  key={h.item.id}
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => {
                    goTo(h.item.id);
                    setFocus(false);
                  }}
                  className={`block w-full border-b border-[#f1f0ec] px-4 py-2.5 text-left last:border-b-0 ${
                    i === cursor ? "bg-[#eef4fc]" : "hover:bg-[#faf9f6]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-semibold text-[#0b0b0b]">{h.item.title}</span>
                    <span className="ml-auto text-[11.5px] text-[#6b6963]">{h.group ?? h.section.title}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[12.5px] text-[#52514e]">
                    {highlightRuns(h.snippet, h.matched).map((r, k) =>
                      r.hit ? (
                        <mark key={k} className="rounded-sm bg-[#fff2b3] px-0.5 text-inherit">
                          {r.text}
                        </mark>
                      ) : (
                        <span key={k}>{r.text}</span>
                      )
                    )}
                  </p>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <section id="about-this-guide" className="scroll-mt-4">
        <button
          onClick={() => setAboutOpen(!aboutOpen)}
          aria-expanded={aboutOpen}
          className={SECTION_BTN}
        >
          <h3 className="text-[16px] font-semibold tracking-tight text-[#0b0b0b]">About this guide</h3>
          <Chevron open={aboutOpen} />
        </button>
        {aboutOpen && (
          <div className="mt-3 flex flex-col gap-2 text-[14px] leading-relaxed text-[#2c2b28]">
            {guide.intro.map((p, i) => (
              <p key={i}>
                <Rich text={p} />
              </p>
            ))}
          </div>
        )}
      </section>

      <section id="what-do-you-want-to-do" className="scroll-mt-4">
        <button
          onClick={() => setTasksOpen(!tasksOpen)}
          aria-expanded={tasksOpen}
          className={SECTION_BTN}
        >
          <h3 className="text-[16px] font-semibold tracking-tight text-[#0b0b0b]">
            Navigation Guide <span className="ml-1 text-[12.5px] font-normal text-[#6b6963]">{taskCount} tasks</span>
          </h3>
          <Chevron open={tasksOpen} />
        </button>
        {tasksOpen && (
          <div className="mt-3">
            <div className="mb-3 flex justify-end gap-2 text-[12.5px]">
              <button onClick={expandAll} className="btn btn-sm">
                Expand all
              </button>
              <button onClick={collapseAll} className="btn btn-sm">
                Collapse all
              </button>
            </div>
            <div className="flex flex-col gap-5">
            {contents.map((s) => (
              <div key={s.id}>
                <h4 className="mb-2 text-[12px] font-bold uppercase tracking-wide text-[#6b6963]">{s.title}</h4>
                <div className="flex flex-col gap-2">
                  {sectionItems(s).map((it) => (
                    <a
                      key={it.id}
                      href={`#${it.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        goTo(it.id);
                      }}
                      className="group flex flex-col gap-0.5 card px-3.5 py-2.5 shadow-sm transition hover:border-[#2a78d6] hover:shadow"
                    >
                      <span className="flex items-baseline gap-2">
                        <span className="text-[13.5px] font-semibold text-[#0b0b0b] group-hover:text-[#2570c8]">{it.title}</span>
                      </span>
                      <span className="text-[12px] text-[#6b6963]">{it.where}</span>
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
          </div>
        )}
      </section>

      {guide.sections.map((s) => {
        const open = openSections.has(s.id);
        return (
          <section key={s.id} id={s.id} className="scroll-mt-4">
            <button
              onClick={() => toggleSection(s.id)}
              aria-expanded={open}
              className={SECTION_BTN}
            >
              <h3 className="text-[16px] font-semibold tracking-tight text-[#0b0b0b]">{s.title}</h3>
              <Chevron open={open} />
            </button>
            {open && (
              <div className="mt-3 flex flex-col gap-3">
                {s.intro && <p className="text-[13.5px] text-[#52514e]">{s.intro}</p>}

                {(s.kind === "task" || s.kind === "rules" || s.kind === "developer") &&
                  (s.items ?? []).map((it) => (
                    <ItemCard
                      key={it.id}
                      item={it}
                      guide={guide.id}
                      open={openItems.has(it.id)}
                      onToggle={() => toggleItem(it.id)}
                      isNew={isRecent(it.addedOn)}
                      onEdit={editGuide ? () => setEditingId(it.id) : undefined}
                    />
                  ))}

                {s.kind === "trouble" &&
                  (s.groups ?? []).map((g) => (
                    <div key={g.id} className="flex flex-col gap-2">
                      <h4 className="mt-1 text-[13px] font-bold text-[#52514e]">{g.title}</h4>
                      {g.items.map((it) => (
                        <ItemCard
                          key={it.id}
                          item={it}
                          guide={guide.id}
                          open={openItems.has(it.id)}
                          onToggle={() => toggleItem(it.id)}
                          isNew={isRecent(it.addedOn)}
                          onEdit={editGuide ? () => setEditingId(it.id) : undefined}
                        />
                      ))}
                    </div>
                  ))}

                {s.kind === "glossary" && (
                  <dl className="grid grid-cols-1 gap-x-6 gap-y-3 card p-4 sm:grid-cols-[200px_1fr]">
                    {(s.terms ?? []).map((t) => (
                      <div key={t.term} className="contents">
                        <dt className="text-[13.5px] font-semibold text-[#0b0b0b]">{t.term}</dt>
                        <dd className="text-[13.5px] text-[#2c2b28]">{t.def}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                {s.kind === "contacts" && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(["head_admin", "head_technical"] as const).map((role) => {
                      const people = contacts.filter((c) => c.contact_role === role);
                      return (
                        <div key={role} className="card p-4">
                          <div className="text-[11.5px] font-bold uppercase tracking-wide text-[#6b6963]">
                            {CONTACT_LABEL[role]}
                          </div>
                          <p className="mt-1 text-[13px] text-[#52514e]">{CONTACT_FOR[role]}</p>
                          {people.length === 0 ? (
                            <p className="mt-2 text-[13px] text-[#6b6963]">Not assigned yet. Ask an admin.</p>
                          ) : (
                            people.map((p) => (
                              <p key={p.email} className="mt-2 text-[13.5px]">
                                <span className="font-semibold text-[#0b0b0b]">{p.name}</span>
                                <br />
                                <a href={`mailto:${p.email}`} className="text-[#2570c8] hover:underline">
                                  {p.email}
                                </a>
                              </p>
                            ))
                          )}
                        </div>
                      );
                    })}
                    <p className="text-[12.5px] text-[#6b6963] sm:col-span-2">
                      Can&apos;t sign in at all? Double-check your details and try again; if it still fails, contact an admin.
                    </p>
                  </div>
                )}

                {s.kind === "news" && (
                  <ul className="flex flex-col gap-2 card p-4">
                    {guide.news.map((n, i) => (
                      <li key={i} className="flex gap-3 text-[13.5px]">
                        <span className="w-[110px] shrink-0 text-[12.5px] text-[#6b6963]">{fmtDate(n.date)}</span>
                        <span className="flex-1">
                          {n.text}{" "}
                          {n.itemId && (
                            <a
                              href={`#${n.itemId}`}
                              onClick={(e) => {
                                e.preventDefault();
                                goTo(n.itemId!);
                              }}
                              className="text-[#2570c8] hover:underline"
                            >
                              See it
                            </a>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>
        );
      })}
      {editingItem && editGuide && (
        <GuideEditor
          key={editingItem.id}
          guide={editGuide.id}
          item={editingItem}
          onClose={() => setEditingId(null)}
          onChanged={() => router.refresh()}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// The Help tab shell. Agents get the Agent guide only. Admins also get the Admin
// guide (Simple or Detailed), picked with two drop-downs. The default is the
// Admin guide, Simple edition, and the choice is not remembered between visits.

type View = "agent" | "admin-simple" | "admin-detailed";
export type HelpGuides = {
  agent: Guide;
  adminSimple?: Guide;
  adminDetailed?: Guide;
  // Admins reading in another language: the English guides the task editor works on.
  edit?: { agent: Guide; adminDetailed?: Guide };
};

const SELECT = "input input-sm";

export default function HelpClient({
  guides,
  contacts,
  isAdmin,
}: {
  guides: HelpGuides;
  contacts: Contact[];
  isAdmin: boolean;
}) {
  const openId = useSearchParams().get("open");
  const [view, setView] = useState<View>(isAdmin && guides.adminSimple ? "admin-simple" : "agent");

  const byView: Record<View, Guide | undefined> = {
    agent: guides.agent,
    "admin-simple": guides.adminSimple,
    "admin-detailed": guides.adminDetailed,
  };
  const guide = byView[view] ?? guides.agent;

  // Which guides contain an id, so a "?" button or a shared link opens the right one.
  const owners = useMemo(() => {
    const m = new Map<string, View[]>();
    (Object.keys(byView) as View[]).forEach((v) => {
      const g = byView[v];
      if (!g) return;
      const ids = [
        ...g.sections.map((s) => s.id),
        ...g.sections.flatMap((s) => [...(s.items ?? []), ...(s.groups ?? []).flatMap((x) => x.items)].map((i) => i.id)),
      ];
      for (const id of ids) m.set(id, [...(m.get(id) ?? []), v]);
    });
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guides]);

  // Follows a link only when the link itself changes (page load, a "?" button, a pasted
  // link). It must not re-run when the reader picks a guide in the drop-down, or a leftover
  // #id from the other guide would snap the view straight back.
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);
  useEffect(() => {
    const run = () => {
      const id = openId || decodeURIComponent(window.location.hash.replace(/^#/, ""));
      const where = id ? owners.get(id) : undefined;
      if (where && !where.includes(viewRef.current)) setView(where[0]);
    };
    run();
    window.addEventListener("hashchange", run);
    return () => window.removeEventListener("hashchange", run);
  }, [owners, openId]);

  // A reader's own pick of guide or edition: also drop the #id of whatever was open before.
  const pick = (v: View) => {
    if (typeof window !== "undefined" && window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    setView(v);
  };

  const family = view === "agent" ? "agent" : "admin";
  const edition = view === "admin-detailed" ? "Detailed" : "Simple";
  const exportEdition = edition; // the PDF is always the edition on screen

  // The PDF for the chosen edition (admins choose Simple or Detailed when exporting).
  const pdfGuide = family === "admin" ? (exportEdition === "Detailed" ? guides.adminDetailed : guides.adminSimple) ?? guide : guide;
  const downloadUrl =
    family === "admin" ? `/help/export?guide=admin&edition=${exportEdition.toLowerCase()}` : "/help/export?guide=agent";

  const extra = isAdmin ? (
    <>
      <label className="flex items-center gap-1.5">
        Guide
        <select
          className={SELECT}
          value={family}
          onChange={(e) => {
            pick(e.target.value === "agent" ? "agent" : "admin-simple");
          }}
        >
          <option value="admin">Admin guide</option>
          <option value="agent">Agent guide</option>
        </select>
      </label>
      {family === "admin" && guides.adminDetailed && (
        <label className="flex items-center gap-1.5">
          Edition
          <select
            className={SELECT}
            value={edition}
            onChange={(e) => {
              pick(e.target.value === "Detailed" ? "admin-detailed" : "admin-simple");
            }}
          >
            <option value="Simple">Simple</option>
            <option value="Detailed">Detailed (with developer handover)</option>
          </select>
        </label>
      )}
    </>
  ) : null;

  return (
    <GuideView
      key={view}
      guide={guide}
      contacts={contacts}
      pdfName={guidePdfName(pdfGuide)}
      downloadUrl={downloadUrl}
      headerExtra={extra}
      openId={openId}
      editGuide={
        isAdmin
          ? family === "admin"
            ? (guides.edit?.adminDetailed ?? guides.adminDetailed)
            : (guides.edit?.agent ?? guides.agent)
          : undefined
      }
    />
  );
}
