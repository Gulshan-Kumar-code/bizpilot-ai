import { useState } from "react";
import { ChatPanel } from "./ChatPanel";

export function FloatingAiLauncher({ businessId }: { businessId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-6 w-[380px] h-[520px] rounded-2xl border border-base-700 bg-base-900 shadow-2xl shadow-black/40 z-40 flex flex-col overflow-hidden">
          <div className="flex justify-between items-center px-4 py-3 border-b border-base-800 bg-base-800/50">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-gold animate-pulse" />
              <span className="text-sm font-display font-medium text-base-100">AI Employee</span>
            </div>
            <button onClick={() => setOpen(false)} className="text-base-400 hover:text-base-100 text-lg leading-none">
              ×
            </button>
          </div>
          <div className="flex-1 min-h-0">
            <ChatPanel businessId={businessId} compact />
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-gold text-base-950 font-medium pl-3 pr-4 py-3 shadow-lg shadow-black/30 hover:brightness-95 transition"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-base-950/40" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-base-950" />
        </span>
        <span className="text-sm">{open ? "Close" : "Ask your employee"}</span>
      </button>
    </>
  );
}
