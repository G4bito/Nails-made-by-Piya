import { Hero } from "./Hero";
import { Directory } from "./Directory";
import { usePublic } from "./usePublic";
import { Save, useSaved } from "./Saved";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Routes,
  Route,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  Heart,
  Layers,
  Search,
  ChevronDown,
  ArrowUpRight,
  ArrowUp,
  X,
  SlidersHorizontal,
  LayoutDashboard,
  Grid2x2,
  Columns2,
} from "lucide-react";
import { motion, MotionConfig, useReducedMotion } from "motion/react";
import {
  useArchive,
  useToasts,
  dismiss,
  ordered,
  styles,
  shapes,
  colors,
  layouts,
  sorts,
  sorted,
  type PortfolioWork as Work,
} from "./model";
import { Viewer, Photo, Modal } from "./common";
const Admin = lazy(() => import("./Admin"));
function Toasts() {
  const list = useToasts();
  return (
    <div className="toasts" aria-live="polite">
      {list.map((t) => (
        <button key={t.id} className={t.kind} onClick={() => dismiss(t.id)}>
          {t.text}
          <X size={15} />
        </button>
      ))}
    </div>
  );
}
export default function App() {
  const { data, error } = useArchive(),
    loc = useLocation(),
    base = loc.state?.background || loc;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [base.pathname]);
  if (!data) return <div className="loading">{error || "NM"}</div>;
  return (
    <MotionConfig reducedMotion="user">
      <Toasts />
      <Suspense fallback={<div className="loading">NM</div>}>
        {loc.pathname.startsWith("/admin") ? (
          <Routes>
            <Route path="/admin/*" element={<Admin />} />
          </Routes>
        ) : (
          <>
            <Header />
            <main key={base.pathname}>
              <Routes location={base}>
                <Route
                  path="/"
                  element={<Home obscured={Boolean(loc.state?.background)} />}
                />
                <Route path="/gallery" element={<Gallery />} />
                <Route path="/collections" element={<Directory />} />
                <Route path="/collections/:slug" element={<Gallery />} />
                <Route path="/work/:slug" element={null} />
                <Route path="*" element={<Missing />} />
              </Routes>
            </main>
            <footer>
              <Link className="brand" to="/">
                {data.settings.heading} <i>{data.settings.name}</i>
              </Link>{" "}
              <span>&copy; {new Date().getFullYear()}</span>
              <button
                onClick={() =>
                  window.scrollTo({
                    top: 0,
                    behavior: matchMedia("(prefers-reduced-motion: reduce)")
                      .matches
                      ? "instant"
                      : "smooth",
                  })
                }
              >
                Back to top <ArrowUp size={15} />
              </button>
            </footer>
            <Routes>
              <Route path="/work/:slug" element={<Detail />} />
              <Route path="*" element={null} />
            </Routes>
          </>
        )}
      </Suspense>
    </MotionConfig>
  );
}
function Missing() {
  return (
    <div className="page">
      <h2>Unavailable</h2>
      <Link to="/gallery">Browse the archive</Link>
    </div>
  );
}
function Detail() {
  const { slug } = useParams(),
    { works } = usePublic(),
    w = works.find((w) => w.slug === slug),
    go = useNavigate(),
    loc = useLocation();
  const close = () =>
    loc.state?.background ? go(-1) : go("/gallery", { replace: true });
  const sequence: Work[] = loc.state?.sequence
    ? ordered(loc.state.sequence, works)
    : works;
  const previous =
    sequence[
      (sequence.findIndex((x) => x.id === w?.id) + sequence.length - 1) %
        sequence.length
    ];
  const next =
    sequence[(sequence.findIndex((x) => x.id === w?.id) + 1) % sequence.length];
  return w ? (
    <Viewer
      key={w.id}
      w={w}
      close={close}
      previous={
        sequence.length > 1 && previous
          ? () =>
              go("/work/" + previous.slug, { replace: true, state: loc.state })
          : undefined
      }
      next={
        sequence.length > 1 && next
          ? () => go("/work/" + next.slug, { replace: true, state: loc.state })
          : undefined
      }
    />
  ) : (
    <Modal close={close}>
      <p>Set unavailable.</p>
      <button onClick={close}>View gallery</button>
    </Modal>
  );
}
function Header() {
  const saved = useSaved((s) => s.ids);
  const [menu, open] = useState(false),
    [scroll, set] = useState(""),
    loc = useLocation(),
    { settings, collections, works } = usePublic();
  const count = works.filter((w) => saved.includes(w.id)).length;
  useEffect(() => {
    open(false);
  }, [loc.pathname]);
  useEffect(() => {
    function update() {
      set(window.scrollY > 0 ? "solid" : "");
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  const links = [
    "Home",
    "Gallery",
    ...(collections.length ? ["Collections"] : []),
  ].map((name, i) => (
    <NavLink
      key={name}
      onClick={() => open(false)}
      to={i ? "/" + name.toLowerCase() : "/"}
    >
      {name}
    </NavLink>
  ));
  return (
    <>
      <header className={scroll}>
        <Link className="brand" to="/">
          {settings.heading} <i>{settings.name}</i>
        </Link>
        <nav>{links}</nav>
        <Link
          onClick={() => window.scrollTo(0, 0)}
          className="saved-link"
          aria-label={"Saved designs (" + count + ")"}
          title="Saved designs"
          to="/gallery?saved=1"
        >
          <Heart />
          {count > 0 && <span>{count}</span>}
        </Link>
        <button
          aria-label="Open menu"
          className="burger"
          onClick={() => open(true)}
        >
          <span />
          <span />
        </button>
      </header>
      {menu && (
        <Modal kind="menu" close={() => open(false)}>
          <button aria-label="Close menu" onClick={() => open(false)}>
            <X />
          </button>
          <small>Explore</small>
          {links}
          <Link to="/gallery?saved=1" onClick={() => open(false)}>
            Saved <sup>{count}</sup>
          </Link>
        </Modal>
      )}
    </>
  );
}
function Home({ obscured }: { obscured: boolean }) {
  const { works, settings: s, collections } = usePublic();
  const featured = works.filter((w) => w.featured),
    custom = ordered(s.hero, works);
  const picks = (featured.length ? featured : works).slice(0, 8);
  return (
    <>
      <Hero
        obscured={obscured}
        slides={custom.length ? custom : works.slice(0, 4)}
        settings={s}
      />
      <section id="portfolio" className="blockpad">
        <small>01 / Portfolio</small>
        <div className="section-title">
          <h2>
            Selected <em>Works</em>
          </h2>
          <Link className="line" to="/gallery">
            View All Works <ArrowUpRight />
          </Link>
        </div>
        <div className="selected">
          {picks.map((w) => (
            <Tile w={w} key={w.id} sequence={picks.map((x) => x.id)} />
          ))}
        </div>
      </section>
      {collections.length > 0 && <Directory home />}
    </>
  );
}
function Tile({ w, sequence }: { w: Work; sequence?: string[] }) {
  const [peek, setPeek] = useState(false),
    reduce = useReducedMotion();
  const loc = useLocation(),
    cat = useArchive().data!.categories.find(
      (c) => c.visible && c.id === w.category,
    );
  return (
    <motion.article
      layout="position"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse" && !reduce) setPeek(true);
      }}
      onPointerLeave={() => setPeek(false)}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      transition={{
        duration: 0.4,
        layout: { type: "spring", stiffness: 230, damping: 31 },
      }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "100px" }}
    >
      <Link to={"/work/" + w.slug} state={{ background: loc, sequence }}>
        <Photo photo={w.images[0]} alt={w.title} focus={w.focus} />
        {w.images.length > 1 && (
          <>
            <span className="angles">
              <Layers />
              {w.images.length}
            </span>
            {peek && (
              <span className="peek">
                <Photo photo={w.images[1]} alt="" eager />
              </span>
            )}
          </>
        )}
        <div className="meta">
          <div>
            <h3>{w.title}</h3>
            {cat?.name}
            {w.demo && " · Sample"}
          </div>
          <ArrowUpRight />
        </div>
      </Link>
      <Save work={w} />
    </motion.article>
  );
}
const shades = [
  "#c6977a",
  "#e4a4b7",
  "#fff9ec",
  "#27252b",
  "#b72037",
  "#805243",
  "#d6b069",
  "#769acc",
  "conic-gradient(#dfa5b5,#95a6cd,#f6cf8b,#dfa5b5)",
];
function Gallery() {
  const saved = useSaved((s) => s.ids),
    [params, setParams] = useSearchParams(),
    onlySaved = params.has("saved"),
    [query, search] = useState("");
  const showSaved = (v: boolean) => {
    const values = new URLSearchParams(params);
    if (v) values.set("saved", "1");
    else values.delete("saved");
    setParams(values, { replace: true, preventScrollReset: true });
  };
  const searchRef = useRef<HTMLInputElement>(null);
  const { slug } = useParams(),
    { works, categories, settings, collections } = usePublic(),
    collection = collections.find((c) => c.id === slug),
    [cat, choose] = useState(""),
    [filters, change] = useState(["", "", ""]),
    [sort, sortBy] = useState(slug ? sorts[3] : sorts[0]),
    [layout, display] = useState(
      localStorage.getItem("layout") || settings.layout,
    ),
    [show, toggle] = useState(false),
    [limit, more] = useState(120);
  if (slug && !collection) return <Missing />;
  const [style, shape, color] = filters,
    list = sorted(
      (collection ? ordered(collection.ids, works) : works).filter(
        (w) =>
          (!onlySaved || saved.includes(w.id)) &&
          (!query.trim() ||
            [w.title, w.id, w.shape, ...w.color, ...w.style]
              .join(" ")
              .toLowerCase()
              .includes(query.toLowerCase().trim())) &&
          (!cat || cat === w.category) &&
          (!style || w.style.includes(style)) &&
          (!shape || shape === w.shape) &&
          (!color || w.color.includes(color)),
      ),
      sort,
    ),
    reset = () => {
      showSaved(false);
      search("");
      choose("");
      change(["", "", ""]);
    };
  const sequence = list.map((w) => w.id);
  return (
    <section className="page">
      <small>
        {collection ? (
          <Link to="/collections">← Collections</Link>
        ) : works.some((w) => w.demo) ? (
          "The Portfolio · Includes samples"
        ) : (
          "The Portfolio"
        )}
      </small>
      <h2>
        {collection ? (
          <>
            {collection.name} <sup>{list.length} Works</sup>
          </>
        ) : (
          <>
            {settings.heading} <em>{settings.name}</em>
          </>
        )}
      </h2>
      <div className="bar">
        <div className="archive-search">
          <Search />
          <input
            aria-label="Search nail designs"
            ref={searchRef}
            type="search"
            placeholder="Search by name, style or shade"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {query && (
            <button
              onClick={() => {
                search("");
                searchRef.current?.focus();
              }}
              aria-label="Clear search"
            >
              <X />
            </button>
          )}
        </div>
        <div className="cats">
          {[
            { id: "", name: "All Works" },
            ...categories.filter((c) => works.some((w) => w.category === c.id)),
          ].map((c) => (
            <button
              key={c.id}
              aria-pressed={cat === c.id}
              className={cat === c.id ? "active" : ""}
              onClick={() => choose(c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div className="row">
          <button onClick={() => toggle(true)}>
            <SlidersHorizontal /> Filters
            {filters.some(Boolean) && (
              <span className="filter-count">
                {filters.filter(Boolean).length}
              </span>
            )}
          </button>
          <div className="sort">
            <ChevronDown />
            <select
              aria-label="Sort"
              value={sort}
              onChange={(e) => sortBy(e.target.value)}
            >
              {sorts.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          {[LayoutDashboard, Grid2x2, Columns2].map((Icon, i) => (
            <button
              key={i}
              aria-label={layouts[i]}
              aria-pressed={layout === layouts[i]}
              title={layouts[i]}
              className={layout === layouts[i] ? "active" : ""}
              onClick={() => {
                display(layouts[i]);
                localStorage.setItem("layout", layouts[i]);
              }}
            >
              <Icon />
            </button>
          ))}
        </div>
      </div>
      <div className="discovery">
        <div className="shades" role="group" aria-label="Filter by colour">
          {colors.map(
            (name, i) =>
              works.some((w) => w.color.includes(name)) && (
                <button
                  key={name}
                  title={name}
                  aria-label={"Filter by " + name}
                  aria-pressed={color === name}
                  onClick={() =>
                    change([style, shape, color === name ? "" : name])
                  }
                >
                  <span style={{ background: shades[i] }} />
                </button>
              ),
          )}
        </div>
        <button
          className="saved-filter"
          aria-pressed={onlySaved}
          onClick={() => showSaved(!onlySaved)}
        >
          <Heart fill={onlySaved ? "currentColor" : "none"} />
          Saved {works.filter((w) => saved.includes(w.id)).length || ""}
        </button>
      </div>
      {(cat || filters.some(Boolean)) && (
        <div className="clear">
          <span>{filters.filter(Boolean).join(" \u00b7 ")}</span>
          <button onClick={reset}>
            Reset filters <X />
          </button>
        </div>
      )}
      {show && (
        <Modal close={() => toggle(false)} kind="sheet">
          <button aria-label="Close" onClick={() => toggle(false)}>
            <X />
          </button>
          <h3>Filter designs</h3>
          {[styles, shapes, colors].map((group, i) => (
            <fieldset key={i}>
              <legend>{["Style", "Shape", "Color"][i]}</legend>
              {group.map((v) => (
                <button
                  key={v}
                  aria-pressed={filters[i] === v}
                  className={filters[i] === v ? "active" : ""}
                  onClick={() =>
                    change(
                      filters.map((old, j) =>
                        j === i ? (old === v ? "" : v) : old,
                      ),
                    )
                  }
                >
                  {v}
                </button>
              ))}
            </fieldset>
          ))}
          <button onClick={reset}>Clear all</button>
          <button className="primary" onClick={() => toggle(false)}>
            Show {list.length} works
          </button>
        </Modal>
      )}
      <div
        className={"gallery " + layout}
        style={{ "--gap": settings.spacing + "px" } as React.CSSProperties}
      >
        {list.slice(0, limit).map((w) => (
          <Tile key={w.id} w={w} sequence={sequence} />
        ))}
      </div>
      {!list.length && (
        <p>
          {onlySaved && !saved.length
            ? "Tap the heart on a design to save it on this device."
            : "No matching works."}{" "}
          <button className="active" onClick={reset}>
            View all
          </button>
        </p>
      )}
      {limit < list.length && (
        <button onClick={() => more(limit + 32)}>Show more works</button>
      )}
    </section>
  );
}
