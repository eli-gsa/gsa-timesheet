"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { LeadType } from "@/lib/types";
import { slotTime } from "@/lib/types";
import { addLeadType, removeLeadType, updateHoursPerDay, updateDefaultViewWindow } from "@/lib/actions/settings";
import { addAdminEmail, addAllowedDomain, removeAdminEmail, removeAllowedDomain } from "@/lib/actions/agents";
import { useBusyTransition } from "@/components/BusyOverlay";
import HelpLink from "@/components/HelpLink";
import { useConfirm, useToast } from "@/components/Toast";
import { useUnsavedGuard } from "@/components/unsaved";

export default function SettingsClient({
  leadTypes,
  hoursPerDay,
  defaultView,
  domains,
  adminEmails,
}: {
  leadTypes: LeadType[];
  hoursPerDay: number;
  defaultView: { startSlot: number; endSlot: number };
  domains: string[];
  adminEmails: string[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useBusyTransition();
  const [newType, setNewType] = useState("");
  const [hours, setHours] = useState(String(hoursPerDay));
  const [start, setStart] = useState(defaultView.startSlot);
  const [end, setEnd] = useState(defaultView.endSlot);
  const toast = useToast();
  const confirm = useConfirm();
  const [err, setErr] = useState<string | null>(null);
  const hoursNum = Number(hours);
  const hoursOk = hours.trim() !== "" && hoursNum > 0 && hoursNum <= 24;
  useUnsavedGuard(hours !== String(hoursPerDay) || start !== defaultView.startSlot || end !== defaultView.endSlot);
  const [newDomain, setNewDomain] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");

  function refresh() {
    router.refresh();
  }

  return (
    <div className="max-w-2xl flex flex-col gap-5">
      <h2 className="page-title flex items-center gap-2 -mb-1">
          Settings <HelpLink to="settings" />
        </h2>

      <div className="card p-4">
        <h3 className="text-[13.5px] font-semibold mb-1">Hours per working day</h3>
        <p className="text-[12px] text-[#6b6963] mb-2.5">Used for the day counts in My Summary and Project Summary.</p>
        <div className="flex items-end gap-2 flex-wrap">
          <label className="flex flex-col gap-1 text-[12px] text-[#52514e]">
            Hours
            <input
              type="number"
              min={0.5}
              max={24}
              step={0.5}
              value={hours}
              onChange={(e) => {
                setHours(e.target.value);
              }}
              className="input ctl w-24"
            />
          </label>
          <button
            className="btn ctl"
            disabled={isPending || !hoursOk}
            onClick={() =>
              startTransition(async () => {
                try {
                  setErr(null);
                  await updateHoursPerDay(hoursNum);
                  toast("Hours per working day saved");
                  refresh();
                } catch (e) {
                  setErr(e instanceof Error ? e.message : "Couldn't save.");
                  toast("Couldn't save", "error");
                }
              })
            }
          >
            Save
          </button>
        </div>
      </div>

      <div className="card p-4">
        <h3 className="text-[13.5px] font-semibold mb-1">Default timesheet view</h3>
        <p className="text-[12px] text-[#6b6963] mb-2.5">
          The hours agents see in their timesheet. It applies to new agents and to agents who have not changed their own view window.
        </p>
        <div className="flex items-end gap-2 flex-wrap">
          <label className="flex flex-col gap-1 text-[12px] text-[#52514e]">
            From
            <select
              value={start}
              onChange={(e) => {
                const v = Number(e.target.value);
                setStart(v);
                if (end <= v) setEnd(Math.min(48, v + 1));
              }}
              className="input ctl w-28"
            >
              {Array.from({ length: 48 }, (_, i) => (
                <option key={i} value={i}>
                  {slotTime(i)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[12px] text-[#52514e]">
            To
            <select
              value={end}
              onChange={(e) => {
                setEnd(Number(e.target.value));
              }}
              className="input ctl w-28"
            >
              {Array.from({ length: 48 }, (_, i) => i + 1)
                .filter((v) => v > start)
                .map((v) => (
                  <option key={v} value={v}>
                    {slotTime(v)}
                  </option>
                ))}
            </select>
          </label>
          <button
            className="btn ctl"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                try {
                  setErr(null);
                  await updateDefaultViewWindow(start, end);
                  toast("Default timesheet view saved");
                  refresh();
                } catch (e) {
                  setErr(e instanceof Error ? e.message : "Couldn't save.");
                  toast("Couldn't save", "error");
                }
              })
            }
          >
            Save
          </button>
        </div>
        {err && <p className="mt-2 text-[12.5px] text-[#8a1f17]">{err}</p>}
      </div>

      <div className="card p-4">
        <h3 className="text-[13.5px] font-semibold mb-2.5">Configure Lead Types</h3>
        <div className="flex flex-col gap-1 mb-3">
          {leadTypes.map((t) => (
            <div key={t.id} className="flex items-center justify-between border border-[#e7e6df] rounded-md px-2.5 py-1.5">
              <span className="text-[13px]">{t.name}</span>
              <button
                className="btn btn-ghost btn-sm !text-[#b3261e]"
                disabled={isPending}
                onClick={async () => {
                  if (!(await confirm({ title: `Remove "${t.name}"?`, message: "It will no longer be offered when logging leads. Leads already logged keep it.", confirmLabel: "Remove", danger: true }))) return;
                  startTransition(async () => {
                    await removeLeadType(t.id, t.name);
                    refresh();
                  });
                }}
              >
                Remove
              </button>
            </div>
          ))}
          {leadTypes.length === 0 && <p className="text-[12.5px] text-[#6b6963]">No lead types yet.</p>}
        </div>
        <div className="flex gap-2">
          <input
            className="input flex-1"
            placeholder="New lead type"
            value={newType}
            onChange={(e) => setNewType(e.target.value)}
          />
          <button
            className="btn btn-primary"
            disabled={isPending || !newType.trim()}
            onClick={() =>
              startTransition(async () => {
                await addLeadType(newType.trim());
                setNewType("");
                refresh();
              })
            }
          >
            Add
          </button>
        </div>
      </div>

      <div className="card p-4">
        <h3 className="text-[13.5px] font-semibold mb-1">Allowed sign-in domains</h3>
        <p className="text-[12px] text-[#6b6963] mb-2.5">
          Only Google accounts on these domains can sign in — enforced server-side, not just in the
          Google account picker.
        </p>
        <div className="flex flex-col gap-1 mb-3">
          {domains.map((d) => (
            <div key={d} className="flex items-center justify-between border border-[#e7e6df] rounded-md px-2.5 py-1.5">
              <span className="text-[13px]">{d}</span>
              <button
                className="btn btn-ghost btn-sm !text-[#b3261e]"
                disabled={isPending}
                onClick={async () => {
                  if (!(await confirm({ title: `Remove ${d}?`, message: "People with this email domain will no longer be able to sign in.", confirmLabel: "Remove", danger: true }))) return;
                  startTransition(async () => {
                    await removeAllowedDomain(d);
                    refresh();
                  });
                }}
              >
                Remove
              </button>
            </div>
          ))}
          {domains.length === 0 && (
            <p className="text-[12.5px] text-[#d03b3b]">
              No domains allowed yet — nobody can sign in until you add one.
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <input
            className="input flex-1"
            placeholder="yourcompany.com"
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
          />
          <button
            className="btn btn-primary"
            disabled={isPending || !newDomain.trim()}
            onClick={() =>
              startTransition(async () => {
                await addAllowedDomain(newDomain.trim());
                setNewDomain("");
                refresh();
              })
            }
          >
            Add
          </button>
        </div>
      </div>

      <div className="card p-4">
        <h3 className="text-[13.5px] font-semibold mb-1">Pre-approved admins</h3>
        <p className="text-[12px] text-[#6b6963] mb-2.5">
          Emails listed here become role=admin automatically the first time they sign in. You can
          also promote/demote anyone after the fact from the Agents page.
        </p>
        <div className="flex flex-col gap-1 mb-3">
          {adminEmails.map((e) => (
            <div key={e} className="flex items-center justify-between border border-[#e7e6df] rounded-md px-2.5 py-1.5">
              <span className="text-[13px]">{e}</span>
              <button
                className="btn btn-ghost btn-sm !text-[#b3261e]"
                disabled={isPending}
                onClick={async () => {
                  if (!(await confirm({ title: `Remove ${e}?`, message: "This email will no longer become an admin when it first signs in. Existing admins stay admins.", confirmLabel: "Remove", danger: true }))) return;
                  startTransition(async () => {
                    await removeAdminEmail(e);
                    refresh();
                  });
                }}
              >
                Remove
              </button>
            </div>
          ))}
          {adminEmails.length === 0 && <p className="text-[12.5px] text-[#6b6963]">None listed.</p>}
        </div>
        <div className="flex gap-2">
          <input
            className="input flex-1"
            placeholder="person@yourcompany.com"
            value={newAdminEmail}
            onChange={(e) => setNewAdminEmail(e.target.value)}
          />
          <button
            className="btn btn-primary"
            disabled={isPending || !newAdminEmail.trim()}
            onClick={() =>
              startTransition(async () => {
                await addAdminEmail(newAdminEmail.trim());
                setNewAdminEmail("");
                refresh();
              })
            }
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
