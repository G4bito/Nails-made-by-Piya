import { useState, type ReactNode } from "react";
import {
  Link,
  NavLink,
  useNavigate,
  useParams,
  useLocation,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import {
  House,
  Images,
  Tags,
  BookOpen,
  Palette,
  Ellipsis,
  ExternalLink,
  LogOut,
  Menu,
  Plus,
  GripVertical,
  Eye,
  Trash2,
  ImagePlus,
  X,
} from "lucide-react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import compress from "browser-image-compression";
import {
  styles,
  colors,
  shapes,
  layouts,
  statuses,
  sorts,
  sorted,
  uid,
  slugify,
  ordered,
  commit,
  repo,
  useArchive,
  toast,
  pending,
  type PortfolioWork as Work,
  type Archive,
  type PortfolioImage,
  type AdminUser,
} from "./model";
import { Photo, Modal, Viewer } from "./common";
const useData = () => useArchive().data!;
const links = [
  "Overview",
  "Portfolio",
  "Upload",
  "Categories",
  "Collections",
  "Appearance",
];
function Login() {
  const cover = useData().works.find((w) => w.status === "Published")
    ?.images[0];
  const [show, toggle] = useState(false),
    [busy, set] = useState(false),
    [error, fail] = useState(""),
    go = useNavigate();
  return (
    <div className="login">
      <div className="login-art">
        {cover && <Photo photo={cover} alt="" full />}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          set(true);
          setTimeout(() => {
            set(false);
            fail("Owner authentication is offline. Use local demo access.");
          }, 450);
        }}
      >
        <b>NM</b>
        <h2>Owner Access</h2>
        <label>
          Email
          <input type="email" required />
        </label>
        <label>
          Password
          <input type={show ? "text" : "password"} required minLength={6} />
        </label>
        <button type="button" onClick={() => toggle(!show)}>
          {show ? "Hide" : "Show"} password
        </button>
        <button disabled={busy}>{busy ? "Checking…" : "Sign In"}</button>
        <p role="alert">{error}</p>
        <p>
          Development only · No authentication. Changes stay in this browser.
        </p>
        <button
          type="button"
          className="primary"
          onClick={() => {
            sessionStorage.setItem("demo", "yes");
            go("/admin");
          }}
        >
          Open local demo
        </button>
      </form>
    </div>
  );
}
export default function Admin() {
  const [collapsed, set] = useState(false),
    [more, toggle] = useState(false),
    loc = useLocation(),
    user: AdminUser = { demo: sessionStorage.getItem("demo") === "yes" };
  if (!import.meta.env.DEV) return <p>Development access is disabled.</p>;
  if (loc.pathname === "/admin/login") return <Login />;
  if (!user.demo) return <Navigate to="/admin/login" replace />;
  const icons = [House, Images, Plus, Tags, BookOpen, Palette];
  const nav = links.map((name, i) => {
    const Icon = icons[i];
    return (
      <NavLink
        key={i}
        end
        onClick={() => toggle(false)}
        to={"/admin" + (i ? "/" + name.toLowerCase() : "")}
      >
        <Icon />
        {name}
      </NavLink>
    );
  });
  const extras = (
    <>
      <Link to="/">
        <ExternalLink />
        Preview Website
      </Link>
      <Link to="/admin/login" onClick={() => sessionStorage.removeItem("demo")}>
        <LogOut /> Sign Out
      </Link>
    </>
  );
  return (
    <div className={"admin " + (collapsed ? "collapsed" : "")}>
      <aside>
        <button aria-label="Toggle sidebar" onClick={() => set(!collapsed)}>
          <Menu />
        </button>
        {!collapsed && (
          <>
            <b>NM</b>
            {nav}
            {extras}
          </>
        )}
      </aside>
      <div className="bottom">
        {nav[0]}
        {nav[1]}
        {nav[2]}
        {nav[4]}
        <button onClick={() => toggle(true)}>
          <Ellipsis />
          More
        </button>
      </div>
      {more && (
        <Modal kind="sheet" close={() => toggle(false)}>
          {nav[3]}
          {nav[5]}
          {extras}
          <button onClick={() => toggle(false)}>Close</button>
        </Modal>
      )}
      <main key={loc.pathname}>
        <small>Nails Made by Piya / Local demo</small>
        <Routes>
          <Route index element={<Overview />} />
          <Route path="portfolio" element={<Library />} />
          <Route path="upload" element={<Editor />} />
          <Route path="edit/:id" element={<Editor />} />
          <Route path="categories" element={<Groups />} />
          <Route path="collections" element={<Groups collections />} />
          <Route path="appearance" element={<Appearance />} />
        </Routes>
      </main>
    </div>
  );
}
function Overview() {
  const { works, collections } = useData();
  return (
    <>
      <h2>Welcome back, Piya</h2>
      <div className="actions">
        <Link className="primary" to="/admin/upload">
          Upload work
        </Link>
        <Link to="/">Preview portfolio ↗</Link>
      </div>
      <div className="stats">
        {["Total", ...statuses, "Collections"].map((s, i) => (
          <div key={s}>
            {s}
            <h3>
              {i === 4
                ? collections.length
                : i
                  ? works.filter((w) => w.status === s).length
                  : works.length}
            </h3>
          </div>
        ))}
      </div>
      {["Recently uploaded", "Featured works"].map((s, i) => (
        <section key={s}>
          <h3>{s}</h3>
          <div className="library">
            {works
              .filter((w) => !i || w.featured)
              .slice(0, 6)
              .map((w) => (
                <Link to={"/admin/edit/" + w.id} key={w.id}>
                  <Photo photo={w.images[0]} alt={w.title} />
                  {w.title}
                  {w.demo && " · Sample"}
                </Link>
              ))}
          </div>
        </section>
      ))}
      <Link to="/admin/appearance">Manage sample content →</Link>
    </>
  );
}
function Item({ id, children }: { id: string; children: ReactNode }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      className="item"
      style={{
        transform: transform
          ? "translate(" + transform.x + "px," + transform.y + "px)"
          : undefined,
        transition,
        zIndex: isDragging ? 5 : 1,
      }}
    >
      <button
        className="grip"
        aria-label="Drag to reorder"
        {...attributes}
        {...listeners}
      >
        <GripVertical />
      </button>
      {children}
    </div>
  );
}
function Sortable<T extends { id: string }>({
  items,
  save,
  render,
  kind = "",
}: {
  items: T[];
  save: (a: T[]) => void;
  render: (a: T) => ReactNode;
  kind?: string;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (over && over.id !== active.id)
          save(
            arrayMove(
              items,
              items.findIndex((x) => x.id === active.id),
              items.findIndex((x) => x.id === over.id),
            ),
          );
      }}
    >
      <SortableContext items={items}>
        <div className={kind}>
          {items.map((x) => (
            <Item key={x.id} id={x.id}>
              {render(x)}
            </Item>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
function Confirm({
  message,
  done,
  close,
}: {
  message: string;
  done: () => void;
  close: () => void;
}) {
  return (
    <Modal close={close}>
      <h3>{message}</h3>
      <button onClick={close}>Cancel</button>
      <button
        className="danger"
        onClick={() => {
          done();
          close();
        }}
      >
        Delete
      </button>
    </Modal>
  );
}
function Select({
  label,
  values,
  value,
  set,
}: {
  label: string;
  values: string[];
  value: string;
  set: (v: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
const flip = (a: string[], v: string) =>
  a.includes(v) ? a.filter((x) => x !== v) : [...a, v];
function Library() {
  const { works, categories } = useData(),
    [q, search] = useState(""),
    [cat, filter] = useState("All"),
    [status, set] = useState("Any"),
    [sort, order] = useState(sorts[3]),
    [list, toggle] = useState(false),
    [ids, select] = useState<string[]>([]),
    [remove, ask] = useState<string[]>([]),
    [view, preview] = useState<Work>();
  const items = sorted(
    works.filter(
      (w) =>
        (w.title + w.id).toLowerCase().includes(q.toLowerCase()) &&
        (cat === "All" ||
          categories.find((c) => c.id === w.category)?.name === cat) &&
        (status === "Any" || status === w.status),
    ),
    sort,
  );
  function edit(keys: string[], changes: Partial<Work>) {
    commit({
      works: works.map((w) => (keys.includes(w.id) ? { ...w, ...changes } : w)),
    });
    select([]);
  }
  return (
    <>
      <h2>Portfolio</h2>
      <div className="actions">
        <input
          placeholder="Search works"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <Select
          label="Category"
          values={["All", ...categories.map((c) => c.name)]}
          value={cat}
          set={filter}
        />
        <Select
          label="Status"
          values={["Any", ...statuses]}
          value={status}
          set={set}
        />
        <Select label="Sort" values={sorts} value={sort} set={order} />
        <button onClick={() => toggle(!list)}>{list ? "Grid" : "List"}</button>
      </div>
      {ids.length > 0 && (
        <div className="actions">
          {ids.length} selected
          <button onClick={() => edit(ids, { status: "Published" })}>
            Publish
          </button>
          <button onClick={() => edit(ids, { status: "Hidden" })}>Hide</button>
          <button onClick={() => ask(ids)}>Delete selected</button>
          <button onClick={() => select([])}>Clear</button>
        </div>
      )}
      <Sortable
        items={items}
        kind={list ? "list" : "library"}
        save={(a) => {
          order(sorts[3]);
          repo.reorderWorks(
            works.map((w) => (items.includes(w) ? a.shift()! : w)),
          );
        }}
        render={(w) => (
          <>
            <label>
              <input
                type="checkbox"
                checked={ids.includes(w.id)}
                onChange={() => select(flip(ids, w.id))}
              />
              {w.title}
            </label>
            <Photo photo={w.images[0]} alt={w.title} />
            <span>
              {w.status}
              {w.demo && " · Sample"}
            </span>
            <Link to={"/admin/edit/" + w.id}>Edit</Link>
            <button onClick={() => preview(w)} aria-label="Preview">
              <Eye />
            </button>
            <button onClick={() => edit([w.id], { featured: !w.featured })}>
              {w.featured ? "Unfeature" : "Feature"}
            </button>
            <button
              onClick={() => {
                const id = newId();
                repo.createWork({
                  ...w,
                  id,
                  title: w.title + " copy",
                  slug: w.slug + "-" + id,
                  status: "Draft",
                });
              }}
            >
              Duplicate
            </button>
            <button aria-label="Delete work" onClick={() => ask([w.id])}>
              <Trash2 />
            </button>
          </>
        )}
      />
      {view && <Viewer w={view} preview close={() => preview(undefined)} />}
      {remove.length > 0 && (
        <Confirm
          message={"Delete " + remove.length + " works?"}
          close={() => ask([])}
          done={() => {
            commit({ works: works.filter((w) => !remove.includes(w.id)) });
            select([]);
          }}
        />
      )}
    </>
  );
}
const newId = () => "LN-" + uid().slice(0, 8).toUpperCase();
function Editor() {
  const { id } = useParams(),
    { works, categories, collections } = useData(),
    old = works.find((w) => w.id === id),
    go = useNavigate();
  const [w, set] = useState<Work>(
      () =>
        old ?? {
          id: newId(),
          title: "",
          slug: "",
          images: [],
          focus: "50% 50%",
          category: categories[0]?.id || "",
          description: "",
          style: [],
          color: [],
          shape: "",
          date: new Date().toLocaleDateString("sv-SE"),
          status: "Draft",
          featured: false,
          demo: false,
        },
    ),
    [groups, assign] = useState(
      collections.filter((c) => c.ids.includes(w.id)).map((c) => c.id),
    ),
    [busy, progress] = useState(0),
    [view, preview] = useState(false);
  function change(x: Partial<Work>) {
    set((v) => ({ ...v, ...x }));
  }
  async function upload(files: FileList | null) {
    if (!files?.length || busy) return;
    progress(1);
    for (const [i, file] of Array.from(files).entries())
      try {
        if (!/^image\/(jpeg|png|webp|avif|heic|heif)$/i.test(file.type))
          throw Error();
        const full = await compress(file, {
            maxWidthOrHeight: 2600,
            maxSizeMB: 3,
            fileType: "image/webp",
            initialQuality: 0.94,
            useWebWorker: false,
            onProgress: (p) =>
              progress(
                Math.max(1, Math.round(((i + p / 100) * 100) / files.length)),
              ),
          }),
          thumb = await compress(full, {
            maxWidthOrHeight: 680,
            fileType: "image/webp",
            useWebWorker: false,
            initialQuality: 0.88,
          }),
          img = await createImageBitmap(full),
          id = uid(),
          ratio = img.width / img.height;
        img.close();
        await repo.uploadImage({ id, full, thumb });
        set((v) => ({
          ...v,
          images: [...v.images, { id, full: "", thumb: "", ratio }],
        }));
        toast("Photograph uploaded.");
      } catch {
        toast(
          "Cannot process " +
            file.name +
            ". Check image format or available storage.",
          "error",
        );
      }
    progress(0);
  }
  async function save(status: string) {
    if (!w.images.length || !w.title.trim())
      return toast("Choose a photo and enter a title.", "warning");
    const item = {
      ...w,
      status,
      slug: w.slug || (slugify(w.title) || "work") + "-" + w.id.toLowerCase(),
      demo: w.images.every((p) => p.full.startsWith("/demo/")),
    };
    const ok = await commit(
      {
        works: old
          ? works.map((x) => (x.id === id ? item : x))
          : [item, ...works],
        collections: collections.map((c) => ({
          ...c,
          ids: groups.includes(c.id)
            ? [...new Set([...c.ids, item.id])]
            : c.ids.filter((x) => x !== item.id),
        })),
      },
      "Work saved · " + status,
    );
    if (ok) {
      item.images.forEach((p) => pending.delete(p.id));
      go("/admin/portfolio");
    }
  }
  return (
    <div className="editor">
      <h2>{old ? "Edit work" : "Upload work"}</h2>
      <small>01 / Photographs · {w.id}</small>
      <label
        className="drop"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.currentTarget.querySelector("input")?.click();
          }
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(e.dataTransfer.files);
        }}
      >
        <ImagePlus />
        Drop photographs or select from device
        <input
          aria-label="Photographs"
          hidden
          type="file"
          accept="image/*"
          multiple
          disabled={!!busy}
          onChange={(e) => {
            upload(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      <label className="camera">
        Take a photo
        <input
          hidden
          type="file"
          capture="environment"
          accept="image/*"
          onChange={(e) => upload(e.target.files)}
        />
      </label>
      {!!busy && <progress value={busy} max={100} />}
      <Sortable
        kind="library"
        items={w.images}
        save={(images) => change({ images })}
        render={(p: PortfolioImage) => (
          <>
            <Photo photo={p} alt="Selected photograph" />
            <button
              onClick={() =>
                change({ images: [p, ...w.images.filter((x) => x !== p)] })
              }
            >
              {p === w.images[0] ? "Cover" : "Make cover"}
            </button>
            <button
              aria-label="Remove photo"
              onClick={() =>
                change({ images: w.images.filter((x) => x !== p) })
              }
            >
              <X />
            </button>
          </>
        )}
      />
      <small>02 / Work information</small>
      <label>
        Work title
        <input
          value={w.title}
          onChange={(e) => change({ title: e.target.value })}
        />
      </label>
      <label>
        Category
        <select
          value={w.category}
          onChange={(e) => change({ category: e.target.value })}
        >
          <option value="">Unassigned</option>
          {categories.map((c) => (
            <option value={c.id} key={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      {(["style", "color"] as const).map((k) => (
        <fieldset key={k}>
          <legend>{k}</legend>
          {(k === "style" ? styles : colors).map((v) => (
            <button
              key={v}
              className={w[k].includes(v) ? "active" : ""}
              onClick={() => change({ [k]: flip(w[k], v) })}
            >
              {v}
            </button>
          ))}
        </fieldset>
      ))}
      <Select
        label="Shape"
        value={w.shape}
        values={["", ...shapes]}
        set={(shape) => change({ shape })}
      />
      <label>
        Description
        <textarea
          value={w.description}
          onChange={(e) => change({ description: e.target.value })}
        />
      </label>
      <fieldset>
        <legend>Collections</legend>
        {collections.map((c) => (
          <button
            key={c.id}
            className={groups.includes(c.id) ? "active" : ""}
            onClick={() => assign(flip(groups, c.id))}
          >
            {c.name}
          </button>
        ))}
      </fieldset>
      <label>
        Date created
        <input
          type="date"
          value={w.date}
          onChange={(e) => change({ date: e.target.value })}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={w.featured}
          onChange={() => change({ featured: !w.featured })}
        />{" "}
        Featured
      </label>
      <small>03 / Preview & publish</small>
      {w.images.length > 0 && (
        <>
          <button
            className="preview"
            aria-label="Preview work"
            onClick={() => preview(true)}
          >
            <Photo photo={w.images[0]} focus={w.focus} alt={w.title} />
            {w.title}
          </button>
          {["Horizontal", "Vertical"].map((s, i) => (
            <label key={s}>
              {s} focus
              <input
                type="range"
                value={parseInt(w.focus.split(" ")[i])}
                onChange={(e) =>
                  change({
                    focus: w.focus
                      .split(" ")
                      .map((x, j) => (i === j ? e.target.value + "%" : x))
                      .join(" "),
                  })
                }
              />
            </label>
          ))}
        </>
      )}
      {view && <Viewer w={w} preview close={() => preview(false)} />}
      <button disabled={!!busy} onClick={() => save("Draft")}>
        Save as Draft
      </button>
      {old && (
        <button disabled={!!busy} onClick={() => save("Hidden")}>
          Hide
        </button>
      )}
      <button
        disabled={!!busy}
        className="primary"
        onClick={() => save("Published")}
      >
        Publish Now
      </button>
    </div>
  );
}
function Picker({
  ids,
  set,
  works,
}: {
  ids: string[];
  set: (ids: string[]) => void;
  works: Work[];
}) {
  return (
    <>
      <select
        aria-label="Add work"
        value=""
        onChange={(e) => set([...ids, e.target.value])}
      >
        <option disabled value="">
          Add work…
        </option>
        {works
          .filter((w) => !ids.includes(w.id))
          .map((w) => (
            <option key={w.id} value={w.id}>
              {w.title}
            </option>
          ))}
      </select>
      <Sortable
        items={ordered(ids, works)}
        save={(a) => set(a.map((w) => w.id))}
        kind="list"
        render={(w) => (
          <>
            <Photo photo={w.images[0]} alt={w.title} />
            {w.title}
            <button
              onClick={() => set([w.id, ...ids.filter((x) => x !== w.id)])}
            >
              {w.id === ids[0] ? "Cover" : "Make cover"}
            </button>
            <button aria-label="Unassign" onClick={() => set(flip(ids, w.id))}>
              <X />
            </button>
          </>
        )}
      />
    </>
  );
}
function Groups({ collections = false }: { collections?: boolean }) {
  const data = useData(),
    key = collections ? "collections" : "categories",
    items = data[key],
    name = collections ? "collection" : "category",
    [edit, set] = useState<Archive["collections"][number]>(),
    [del, ask] = useState("");
  return (
    <>
      <h2>{collections ? "Collections" : "Categories"}</h2>
      <button
        className="primary"
        onClick={() =>
          set({ id: uid(), name: "", visible: true, ids: [], description: "" })
        }
      >
        New {name}
      </button>
      <Sortable
        items={items}
        save={(a) => commit({ [key]: a })}
        kind="list"
        render={(c) => (
          <>
            {c.name} ·{" "}
            {collections
              ? data.collections.find((x) => x.id === c.id)?.ids.length
              : data.works.filter((w) => w.category === c.id).length}{" "}
            works
            <button onClick={() => set({ ids: [], description: "", ...c })}>
              Edit
            </button>
            <button
              onClick={() =>
                commit({
                  [key]: items.map((x) =>
                    x === c ? { ...x, visible: !x.visible } : x,
                  ),
                })
              }
            >
              {c.visible ? "Hide" : "Publish"}
            </button>
            <button onClick={() => ask(c.id)}>Delete</button>
          </>
        )}
      />
      {edit && (
        <Modal kind="sheet" close={() => set(undefined)}>
          <label>
            Name
            <input
              value={edit.name}
              onChange={(e) => set({ ...edit, name: e.target.value })}
            />
          </label>
          {collections && (
            <>
              <label>
                Description
                <textarea
                  value={edit.description}
                  onChange={(e) =>
                    set({ ...edit, description: e.target.value })
                  }
                />
              </label>
              <Picker
                ids={edit.ids}
                set={(ids) => set({ ...edit, ids })}
                works={data.works}
              />
            </>
          )}
          <button onClick={() => set(undefined)}>Cancel</button>
          <button
            className="primary"
            disabled={!edit.name.trim()}
            onClick={async () => {
              if (
                await commit({
                  [key]: items.some((c) => c.id === edit.id)
                    ? items.map((c) => (c.id === edit.id ? edit : c))
                    : [...items, edit],
                })
              )
                set(undefined);
            }}
          >
            Save
          </button>
        </Modal>
      )}
      {del && (
        <Confirm
          message={"Delete " + name + "? Photographs will be kept."}
          close={() => ask("")}
          done={() =>
            commit({
              [key]: items.filter((c) => c.id !== del),
              works: data.works.map((w) =>
                w.category === del ? { ...w, category: "" } : w,
              ),
            })
          }
        />
      )}
    </>
  );
}
function Appearance() {
  const data = useData(),
    [s, set] = useState(data.settings),
    [works, update] = useState(data.works),
    [del, ask] = useState(false);
  return (
    <div className="editor">
      <h2>Appearance</h2>
      <small>{s.subtitle}</small>
      <h3>
        {s.heading} {s.name}
      </h3>
      {(["heading", "subtitle", "name", "seconds", "spacing"] as const).map(
        (k, i) => (
          <label key={k}>
            {
              [
                "Homepage heading",
                "Homepage subtitle",
                "Display name",
                "Slide duration (seconds)",
                "Gallery gap (px)",
              ][i]
            }
            <input
              type={i > 2 ? "number" : "text"}
              value={s[k]}
              onChange={(e) =>
                set({ ...s, [k]: i > 2 ? +e.target.value : e.target.value })
              }
            />
          </label>
        ),
      )}
      <Select
        label="Default layout"
        values={layouts}
        value={s.layout}
        set={(layout) => set({ ...s, layout })}
      />
      <label>
        <input
          type="checkbox"
          checked={s.collections}
          onChange={() => set({ ...s, collections: !s.collections })}
        />{" "}
        Show collections
      </label>
      <h3>Hero order</h3>
      <Picker
        ids={s.hero}
        set={(hero) => set({ ...s, hero })}
        works={works.filter((w) => w.status === "Published")}
      />
      <details>
        <summary>Featured works</summary>
        {works.map((w) => (
          <label key={w.id}>
            <input
              type="checkbox"
              checked={w.featured}
              onChange={() =>
                update(
                  works.map((x) =>
                    x === w ? { ...w, featured: !w.featured } : x,
                  ),
                )
              }
            />
            {w.title}
          </label>
        ))}
      </details>
      <button
        className="primary"
        onClick={() => {
          localStorage.removeItem("layout");
          commit({
            works,
            settings: {
              ...s,
              spacing: Math.min(24, Math.max(2, s.spacing)),
              seconds: Math.max(2, s.seconds),
            },
          });
        }}
      >
        Save appearance
      </button>
      {works.some((w) => w.demo) && (
        <button className="danger" onClick={() => ask(true)}>
          Remove demo content
        </button>
      )}
      {del && (
        <Confirm
          message="Delete all sample photographs? Local uploads will be kept."
          close={() => ask(false)}
          done={async () => {
            const keep = data.works
              .filter((w) => !w.demo)
              .map((w) => ({
                ...w,
                images: w.images.filter((p) => !p.full.startsWith("/demo/")),
              }));
            if (
              await commit({
                works: keep,
                collections: data.collections.filter(
                  (c) =>
                    c.id.length === 36 ||
                    keep.some((w) => c.ids.includes(w.id)),
                ),
              })
            ) {
              update(keep);
              set(useArchive.getState().data!.settings);
            }
          }}
        />
      )}
    </div>
  );
}
