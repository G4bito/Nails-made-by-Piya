import { Heart } from "lucide-react";
import { create } from "zustand";
import { toast, type PortfolioWork } from "./model";

const key = "piya.saved";
function read(): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}
export const useSaved = create<{ ids: string[]; toggle: (id: string) => void }>(
  (set, get) => ({
    ids: read(),
    toggle(id) {
      const before = get().ids,
        ids = before.includes(id)
          ? before.filter((k) => k !== id)
          : [id, ...before];
      set({ ids });
      try {
        localStorage.setItem(key, JSON.stringify(ids));
      } catch {
        toast("Saved for this visit only.", "info");
      }
    },
  }),
);
window.addEventListener("storage", (event) => {
  if (event.key === key || event.key === null)
    useSaved.setState({ ids: read() });
});
export function Save({ work }: { work: PortfolioWork }) {
  const saved = useSaved((s) => s.ids.includes(work.id));
  const action = saved ? "Remove from saved" : "Save on this device";
  return (
    <button
      className="save-design"
      aria-label={action + " · " + work.title}
      title={action}
      aria-pressed={saved}
      onClick={() => useSaved.getState().toggle(work.id)}
    >
      <Heart key={String(saved)} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
