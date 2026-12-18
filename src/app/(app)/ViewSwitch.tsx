"use client";

import { usePathname } from "next/navigation";
import { setViewMode } from "@/lib/actions/viewMode";

// Header button for admins: preview the app as an agent sees it, and switch back.
export default function ViewSwitch({ previewing }: { previewing: boolean }) {
  const path = usePathname();
  return (
    <form action={setViewMode} className="flex items-center gap-2">
      <input type="hidden" name="path" value={path} />
      <input type="hidden" name="mode" value={previewing ? "admin" : "agent"} />
      {previewing && (
        <span className="hidden md:inline rounded-full bg-[#fff4e5] px-2 py-0.5 text-[11px] font-semibold text-[#a85a00]">
          Previewing the agent view
        </span>
      )}
      <button className="btn btn-sm" title={previewing ? "Go back to the admin view" : "See the app as an agent sees it"}>
        {previewing ? "Back to admin view" : "View as agent"}
      </button>
    </form>
  );
}
