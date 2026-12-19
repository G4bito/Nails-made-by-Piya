import Dexie, { type Table } from "dexie";
import { create } from "zustand";
export interface AdminUser {
  demo: boolean;
}
export interface PortfolioImage {
  id: string;
  thumb: string;
  full: string;
  ratio: number;
}
export interface PortfolioWork {
  id: string;
  slug: string;
  title: string;
  category: string;
  style: string[];
  color: string[];
  shape: string;
  date: string;
  description: string;
  featured: boolean;
  status: string;
  images: PortfolioImage[];
  focus: string;
  demo: boolean;
}
export interface Category {
  id: string;
  name: string;
  visible: boolean;
}
export interface Collection extends Category {
  ids: string[];
  description: string;
}
export interface WebsiteSettings {
  hero: string[];
  seconds: number;
  name: string;
  heading: string;
  subtitle: string;
  brandVersion?: number;
  layout: string;
  spacing: number;
  collections: boolean;
}
export interface Archive {
  originalsImported?: boolean;
  extendedCatalog?: boolean;
  works: PortfolioWork[];
  categories: Category[];
  collections: Collection[];
  settings: WebsiteSettings;
}
export const styles = [
    "Minimalist",
    "French Tips",
    "Chrome",
    "Cat Eye",
    "Floral",
    "Coquette",
    "3D Art",
    "Abstract",
    "Luxury",
  ],
  colors = [
    "Nude",
    "Pink",
    "White",
    "Black",
    "Red",
    "Brown",
    "Gold",
    "Blue",
    "Multicolor",
  ],
  shapes = ["Almond", "Square", "Coffin", "Oval", "Round", "Stiletto"],
  layouts = ["Masonry", "Grid", "Editorial"],
  statuses = ["Published", "Draft", "Hidden"],
  sorts = ["Newest First", "Oldest First", "Featured First", "Custom Order"];
export const uid = () => crypto.randomUUID(),
  slugify = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
export const pad = (n: number) => String(n).padStart(2, "0");
type Media = { id: string; thumb: Blob; full: Blob };
const db = new Dexie("LuxeArchive");
db.version(1).stores({ archive: "id", media: "id" });
const table: Table<Archive & { id: string }, string> = db.table("archive"),
  media: Table<Media, string> = db.table("media");
export const repo = {
  load: async () =>
    (await import("./piya")).withPiya(await table.get("local")),
  save: async (data: Archive) =>
    db.transaction("rw", table, media, async () => {
      await table.put({ ...data, id: "local" });
      const used = new Set(
        data.works.flatMap((w) => w.images.map((p) => p.id)),
      );
      await media.bulkDelete(
        (await media.toCollection().primaryKeys()).filter(
          (id) => !used.has(id) && !pending.has(id),
        ),
      );
    }),
  getWorks: async () => (await repo.load()).works,
  getPublishedWorks: async () =>
    (await repo.getWorks()).filter((w) => w.status === "Published"),
  getWorkById: async (id: string) =>
    (await repo.getWorks()).find((w) => w.id === id),
  getWorkBySlug: async (slug: string) =>
    (await repo.getPublishedWorks()).find((w) => w.slug === slug),
  getCategories: async () => (await repo.load()).categories,
  getCollections: async () => (await repo.load()).collections,
  uploadImage: async (item: Media) => {
    await media.put(item);
    pending.add(item.id);
  },
  readImage: (id: string) => media.get(id),
  createWork: (w: PortfolioWork) => commit({ works: [w, ...current().works] }),
  updateWork: (w: PortfolioWork) =>
    commit({ works: current().works.map((x) => (x.id === w.id ? w : x)) }),
  deleteWork: (id: string) =>
    commit({ works: current().works.filter((x) => x.id !== id) }),
  publishWork: (w: PortfolioWork) =>
    repo.updateWork({ ...w, status: "Published" }),
  hideWork: (w: PortfolioWork) => repo.updateWork({ ...w, status: "Hidden" }),
  reorderWorks: (works: PortfolioWork[]) => commit({ works }),
  updateSettings: (settings: WebsiteSettings) => commit({ settings }),
};
export const pending = new Set<string>();
export const useArchive = create<{ data?: Archive; error?: string }>(
  () => ({}),
);
const current = () => useArchive.getState().data!;
export const useToasts = create<{ id: string; text: string; kind: string }[]>(
  () => [],
);
export function dismiss(id: string) {
  useToasts.setState((a) => a.filter((t) => t.id !== id), true);
}
export function toast(text: string, kind = "success") {
  const id = uid();
  useToasts.setState((a) => [...a, { id, text, kind }], true);
  setTimeout(() => dismiss(id), 5000);
}
export async function commit(
  change: Partial<Archive>,
  message = "Changes saved.",
) {
  const data = { ...current(), ...change };
  const ids = new Set(data.works.map((w) => w.id));
  data.collections = data.collections.map((c) => ({
    ...c,
    ids: c.ids.filter((id) => ids.has(id)),
  }));
  data.settings = {
    ...data.settings,
    hero: data.settings.hero.filter((id) => ids.has(id)),
  };
  try {
    await repo.save(data);
    useArchive.setState({ data });
    toast(message);
    return true;
  } catch {
    toast("Could not save. Check browser storage and try again.", "error");
    return false;
  }
}
repo
  .load()
  .then((data) => useArchive.setState({ data }))
  .catch(() =>
    useArchive.setState({
      error: "Allow browser storage, then reload the archive.",
    }),
  );
export const ordered = (ids: string[], works: PortfolioWork[]) =>
  ids
    .map((id) => works.find((w) => w.id === id))
    .filter((w): w is PortfolioWork => !!w);
export function sorted(works: PortfolioWork[], sort: string) {
  return [...works].sort((a, b) =>
    sort === sorts[2]
      ? Number(b.featured) - Number(a.featured)
      : sort === sorts[3]
        ? 0
        : (sort === sorts[1] ? 1 : -1) * a.date.localeCompare(b.date),
  );
}
