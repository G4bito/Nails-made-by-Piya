import { useArchive, ordered } from "./model";
export function usePublic() {
  const data = useArchive().data!,
    works = data.works.filter((w) => w.status === "Published"),
    categories = data.categories.filter((c) => c.visible),
    collections = data.settings.collections
      ? data.collections.filter(
          (c) => c.visible && ordered(c.ids, works).length,
        )
      : [];
  return { ...data, works, categories, collections };
}
