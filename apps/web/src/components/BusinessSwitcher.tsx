import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useBusiness } from "../context/BusinessContext";
import { CreateBusinessModal } from "./CreateBusinessModal";

export function BusinessSwitcher() {
  const { memberships, activeMembership } = useBusiness();
  const [open, setOpen] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-base-800 border border-base-700 text-sm hover:bg-base-700 transition-colors"
      >
        {activeMembership?.business.name ?? "Select business"}
        <span className="text-base-400">▾</span>
      </button>

      {open && (
        <div className="absolute mt-1 w-56 rounded-lg bg-base-800 border border-base-700 shadow-xl overflow-hidden z-10">
          {memberships.map((m) => (
            <button
              key={m.businessId}
              onClick={() => {
                navigate(`/b/${m.business.slug}`);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-base-700 transition-colors"
            >
              {m.business.name}
              <span className="text-base-400 text-xs ml-2">{m.role}</span>
            </button>
          ))}
          <button
            onClick={() => {
              setShowCreate(true);
              setOpen(false);
            }}
            className="w-full text-left px-3 py-2 text-sm text-gold-400 hover:bg-base-700 transition-colors border-t border-base-700"
          >
            + Create new business
          </button>
        </div>
      )}

      {showCreate && <CreateBusinessModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}
