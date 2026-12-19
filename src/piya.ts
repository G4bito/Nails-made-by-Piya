import extra from "./additions.json";
import images from "./originals.json";
import { seed } from "./samples";
import { slugify, type Archive, type PortfolioWork } from "./model";

// Each index points to one reviewed original in the local source manifest.
const sets: [string, string, string, string, number[]][] = [
  ["Cherry French", "Red", "French Tips", "Almond", [40, 39]],
  ["Pearl Lace", "White", "Luxury", "Almond", [30, 31]],
  ["Pink Sugar", "Pink", "Coquette", "Almond", [34, 35]],
  ["Honey Nude", "Nude", "Minimalist", "Almond", [22, 47]],
  ["Merlot", "Red", "Minimalist", "Round", [0, 13]],
  ["Lemon Skies", "Multicolor", "Floral", "Stiletto", [38]],
  ["Amber Blossom", "Brown", "Floral", "Almond", [54]],
  ["Little Bow", "Nude", "Coquette", "Almond", [24, 6, 48]],
  ["Scarlet Garden", "Red", "Floral", "Almond", [5, 44, 53]],
  ["Ballet Slipper", "Pink", "French Tips", "Square", [10, 2, 17, 50]],
  ["Porcelain Moon", "Blue", "Abstract", "Oval", [1]],
  ["Daisy Chain", "White", "3D Art", "Round", [3]],
  ["Red Letter", "Red", "Minimalist", "Square", [4]],
  ["Soft Lines", "Pink", "Abstract", "Round", [7]],
  ["Ivory Glow", "White", "Chrome", "Oval", [8, 11]],
  ["Milk Bath", "White", "Minimalist", "Square", [9]],
  ["Pink Pop", "Pink", "Minimalist", "Square", [12, 28]],
  ["Ruby Glaze", "Red", "Minimalist", "Round", [14, 49]],
  [
    "Ace of Hearts",
    "Multicolor",
    "Abstract",
    "Coffin",
    [15, 19, 20, 23, 51, 52],
  ],
  ["Red Velvet", "Red", "Luxury", "Almond", [16, 21]],
  ["Copper Light", "Brown", "Chrome", "Round", [18, 43]],
  ["Iridescence", "Multicolor", "Cat Eye", "Square", [25, 27]],
  ["Champagne Veil", "Nude", "Luxury", "Almond", [26]],
  ["Gold Dipped", "Gold", "French Tips", "Almond", [29]],
  ["Berry Swirl", "Pink", "Abstract", "Almond", [32]],
  ["Sugar Petals", "Pink", "Floral", "Almond", [33]],
  ["Red Check", "Red", "Abstract", "Square", [36]],
  ["Cloud Tips", "Blue", "French Tips", "Round", [37]],
  ["Pink Ribbon", "Pink", "Coquette", "Stiletto", [41, 42]],
  ["Chalk White", "White", "Minimalist", "Square", [45, 46]],
  ["Petal Relief", "Nude", "3D Art", "Almond", [56]],
  ["Frosted Petals", "White", "Floral", "Almond", [57]],
  ["A Study in Colour", "Multicolor", "", "", [58]],
  ["Petal Collection", "Pink", "Floral", "Almond", [59]],
  ["Before the Set", "Nude", "", "Almond", [55]],
];
const works: PortfolioWork[] = sets.map(
  ([title, color, style, shape, photos], i) => ({
    id: "LN-W" + String(i + 1).padStart(3, "0"),
    slug: "piya-" + slugify(title),
    title,
    style: style ? [style] : [],
    color: [color],
    shape,
    category: [12, 45].includes(photos[0])
      ? "cat4"
      : !style || style === "Minimalist"
        ? ""
        : "cat6",
    date: "",
    description: "",
    featured: i < 6,
    status: "Published",
    demo: false,
    focus: "50% 48%",
    images: photos.map((k) => images[k]),
  }),
);
const groups: [string, number[]][] = [
  ["Scarlet Studies", [0, 4, 8, 12, 17, 19, 26]],
  ["Soft Romance", [2, 9, 13, 16, 24, 25, 28]],
  ["Pearl & Ivory", [1, 11, 14, 15, 29, 31]],
  ["Colour Play", [5, 10, 18, 21, 27]],
  ["The Nude Edit", [3, 6, 7, 20, 22, 23]],
  ["In the Studio", [30, 33, 32, 34]],
];
function originalCatalog(saved?: Archive): Archive {
  if (saved && saved.settings.brandVersion !== 2) {
    const settings = {
      ...saved.settings,
      heading: "Nails Made",
      name: "by Piya",
      subtitle: "Nail Art Portfolio",
      brandVersion: 2,
    };
    Reflect.deleteProperty(settings, "location");
    saved = { ...saved, settings };
  }
  if (saved?.originalsImported) return saved;
  const base = saved ?? seed;
  const retained = base.works.flatMap((w) => {
    if (w.demo && seed.works.some((d) => d.id === w.id && d.title === w.title))
      return [];
    const local = w.images.filter((p) => !p.full.startsWith("/piya/"));
    if (!local.length) return [];
    return [{ ...w, images: local }];
  });
  const keep = new Set(retained.map((w) => w.id));
  const hero = base.settings.hero.filter((k) => keep.has(k));
  const existing = base.collections
    .map((c) => ({ ...c, ids: c.ids.filter((k) => keep.has(k)) }))
    .filter(
      (c) =>
        c.ids.length ||
        (!c.id.startsWith("piya-") &&
          !seed.collections.some((d) => d.id === c.id && d.name === c.name)),
    );
  const additions = works.map((w) =>
    retained.some((x) => x.slug === w.slug)
      ? { ...w, slug: w.slug + "-original" }
      : w,
  );
  return {
    ...base,
    originalsImported: true,
    works: [...retained, ...additions],
    collections: [
      ...existing,
      ...groups.map(([name, nums]) => ({
        name,
        id: "originals-" + slugify(name),
        visible: true,
        description: "",
        ids: nums.map((i) => works[i].id),
      })),
    ],
    settings: {
      ...base.settings,
      hero: hero.length ? hero : [0, 1, 2, 3].map((i) => works[i].id),
    },
  };
}

// Merge once so later owner edits, hiding and deletions survive a reload.
function extendedCatalog(saved?: Archive): Archive {
  const base = originalCatalog(saved);
  if (base.extendedCatalog) return base;
  const additions: PortfolioWork[] = extra.map(
    ({ title, color, style, shape, images }) => {
      const id = "LN-E" + images[0].id.slice(4).padStart(3, "0");
      const slug = "piya-" + slugify(title);
      return {
        id,
        slug: base.works.some((w) => w.slug === slug)
          ? slug + "-" + id.toLowerCase()
          : slug,
        title,
        color: [color],
        style: [style],
        shape,
        images,
        focus: "50% 50%",
        date: "",
        category: style === "Minimalist" ? "" : "cat6",
        demo: false,
        featured: false,
        status: "Published",
        description: "",
      };
    },
  );
  const collections = base.collections.map((c) => {
    const group = groups.findIndex(
      ([name]) => c.id === "originals-" + slugify(name),
    );
    if (group < 0) return c;
    return {
      ...c,
      ids: [
        ...c.ids,
        ...additions
          .filter((_, i) => extra[i].collection === group)
          .map((w) => w.id),
      ],
    };
  });
  return {
    ...base,
    extendedCatalog: true,
    works: [...base.works, ...additions],
    collections,
  };
}

// Keep imported IDs stable for saved galleries and shared links.
const retiredPhotos = new Set(["original-56", "original-57", "original-59", "original-60", "set-21"]);

export function withPiya(saved?: Archive): Archive {
  const catalog = extendedCatalog(saved);
  const works = catalog.works.flatMap(work => {
    const images = work.images.filter(photo => !retiredPhotos.has(photo.id));
    return images.length ? [{ ...work, images }] : [];
  });
  const ids = new Set(works.map(work => work.id));
  return {
    ...catalog,
    works,
    collections: catalog.collections.map(collection => ({
      ...collection,
      ids: collection.ids.filter(id => ids.has(id)),
    })),
    settings: { ...catalog.settings, hero: catalog.settings.hero.filter(id => ids.has(id)) },
  };
}
