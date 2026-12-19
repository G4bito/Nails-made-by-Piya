import { Save, useSaved } from "./Saved";
import { Heart, Layers, Maximize2 } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Routes,
  Route,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  ArrowUpRight,
  ArrowDownRight,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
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
  pad,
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
function usePublic() {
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
                <Route path="/" element={<Home />} />
                <Route path="/gallery" element={<Gallery />} />
                <Route path="/collections" element={<Directory />} />
                <Route path="/collections/:slug" element={<Gallery />} />
                <Route path="/work/:slug" element={<Gallery />} />
                <Route path="*" element={<Missing />} />
              </Routes>
            </main>
            <footer>
              <b>NM</b> {data.settings.heading} {data.settings.name} ©{" "}
              {new Date().getFullYear()}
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
  const next =
    sequence[(sequence.findIndex((x) => x.id === w?.id) + 1) % sequence.length];
  return w ? (
    <Viewer
      key={w.id}
      w={w}
      close={close}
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
  const [menu, open] = useState(false),
    [scroll, set] = useState(""),
    loc = useLocation(),
    { settings, collections } = usePublic();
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
          {links}
        </Modal>
      )}
    </>
  );
}
function Home() {
  const loc = useLocation();
  const { works, settings: s, collections } = usePublic(),
    featured = works.filter((w) => w.featured),
    custom = ordered(s.hero, works),
    slides = custom.length ? custom : works.slice(0, 4),
    n = slides.length;
  const [index, set] = useState(0),
    reduce = useReducedMotion(),
    [paused, pause] = useState(!!reduce),
    [held, hold] = useState(false),
    touch = useRef(0),
    active = index % n,
    playing = loc.pathname === "/" && !held && !paused && n > 1;
  useEffect(() => {
    if (playing) {
      const t = setTimeout(() => set((i) => (i + 1) % n), s.seconds * 1000);
      return () => clearTimeout(t);
    }
  }, [playing, index, n, s.seconds]);
  return (
    <>
      <section
        className="hero"
        onTouchCancel={() => hold(false)}
        onTouchStart={(e) => {
          touch.current = e.touches[0].clientX;
          hold(true);
        }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - touch.current;
          if (n && Math.abs(dx) > 45) set((index + n + (dx < 0 ? 1 : -1)) % n);
          hold(false);
        }}
      >
        {slides.map((w, i) => (
          <div className={"slide " + (i === active ? "show" : "")} key={w.id}>
            {(i === active ||
              i === (active + 1) % n ||
              i === (active + n - 1) % n) && (
              <Photo full photo={w.images[0]} focus={w.focus} alt={w.title} />
            )}
          </div>
        ))}
        <div className="veil" />
        {slides[active] && (
          <Link
            className="open-slide"
            state={{ background: loc, sequence: slides.map((w) => w.id) }}
            to={"/work/" + slides[active].slug}
            aria-label={"View " + slides[active].title}
          >
            <span key={active}>
              <Maximize2 />
              {slides[active].title}
            </span>
          </Link>
        )}
        <div className="identity">
          <small>
            {s.subtitle}
            {slides[active]?.demo && <span className="sample">Sample</span>}
          </small>
          <h1>{s.heading}</h1>
          <i>{s.name}</i>
          <Link className="line" to="/gallery">
            Explore Works <ArrowDownRight size={19} />
          </Link>
        </div>
        {n > 1 && (
          <div
            className="controls"
            onMouseEnter={() => hold(true)}
            onMouseLeave={() => hold(false)}
          >
            <button
              aria-label={paused ? "Play" : "Pause"}
              onClick={() => pause(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
            {pad(active + 1)}
            <div className="slide-picker">
              {slides.map((slide, i) => (
                <button
                  key={slide.id}
                  aria-label={"Show " + slide.title}
                  aria-pressed={i === active}
                  onClick={() => set(i)}
                >
                  {i === active && (
                    <b
                      key={active}
                      style={{
                        animationDuration: s.seconds + "s",
                        animationPlayState: playing ? "running" : "paused",
                      }}
                    />
                  )}
                </button>
              ))}
            </div>
            {pad(n)}
            <button
              aria-label="Previous slide"
              onClick={() => set((active + n - 1) % n)}
            >
              <ArrowLeft />
            </button>
            <button
              aria-label="Next slide"
              onClick={() => set((active + 1) % n)}
            >
              <ArrowRight />
            </button>
          </div>
        )}
      </section>
      <section id="portfolio" className="blockpad">
        <small>01 / Portfolio</small>
        <h2>
          Selected <em>Works</em>
        </h2>
        <div className="selected">
          {(featured.length ? featured : works).slice(0, 8).map((w) => (
            <Tile w={w} key={w.id} />
          ))}
        </div>
        <Link className="line" to="/gallery">
          View All Works <ArrowUpRight />
        </Link>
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
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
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
function Directory({ home = false }: { home?: boolean }) {
  const { collections, works } = usePublic(),
    drag = useRef([0, 0]),
    [progress, set] = useState(0);
  return (
    <section className={home ? "blockpad" : "page"}>
      <small>
        {home ? "02 / Collections" : "Curated series"}
        {works.some((w) => w.demo) && " · Includes samples"}
      </small>
      <h2>
        The <em>Collections</em>
      </h2>
      <div
        className={home ? "rail" : "directory"}
        onMouseDown={(e) => {
          drag.current = [e.pageX, e.currentTarget.scrollLeft];
        }}
        onMouseMove={(e) => {
          if (home && e.buttons === 1)
            e.currentTarget.scrollLeft =
              drag.current[1] + drag.current[0] - e.pageX;
        }}
        onScroll={(e) => {
          const el = e.currentTarget;
          set(el.scrollLeft / (el.scrollWidth - el.clientWidth));
        }}
      >
        {collections.map((c, i) => {
          const items = ordered(c.ids, works);
          return (
            <Link
              draggable={false}
              onClick={(e) => {
                if (
                  home &&
                  e.detail &&
                  Math.abs(e.pageX - drag.current[0]) > 8 &&
                  e.nativeEvent instanceof PointerEvent &&
                  e.nativeEvent.pointerType === "mouse"
                )
                  e.preventDefault();
              }}
              key={c.id}
              to={"/collections/" + c.id}
            >
              <Photo
                photo={items[0].images[0]}
                focus={items[0].focus}
                alt={c.name}
              />
              <small>
                {pad(i + 1)} / {items.length} Works
              </small>
              <h3>{c.name}</h3>
              {c.description}
            </Link>
          );
        })}
      </div>
      {home && (
        <div className="meter">
          <div style={{ width: 25 + 75 * progress + "%" }} />
        </div>
      )}
      {!collections.length && <p>No published collections yet.</p>}
    </section>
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
    [onlySaved, showSaved] = useState(false);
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
          (!cat || cat === w.category) &&
          (!style || w.style.includes(style)) &&
          (!shape || shape === w.shape) &&
          (!color || w.color.includes(color)),
      ),
      sort,
    ),
    reset = () => {
      showSaved(false);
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
            Nails Made <em>by Piya</em>
          </>
        )}
      </h2>
      <div className="bar">
        <div className="cats">
          {[
            { id: "", name: "All Works" },
            ...categories.filter((c) => works.some((w) => w.category === c.id)),
          ].map((c) => (
            <button
              key={c.id}
              className={cat === c.id ? "active" : ""}
              onClick={() => choose(c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div className="row">
          <button onClick={() => toggle(true)}>
            <SlidersHorizontal /> Filters {filters.filter(Boolean).length || ""}
          </button>
          <select
            aria-label="Sort"
            value={sort}
            onChange={(e) => sortBy(e.target.value)}
          >
            {sorts.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {[LayoutDashboard, Grid2x2, Columns2].map((Icon, i) => (
            <button
              key={i}
              aria-label={layouts[i]}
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
        <button className="clear" onClick={reset}>
          {filters.filter(Boolean).join(" · ")} Clear all <X />
        </button>
      )}
      {show && (
        <Modal close={() => toggle(false)} kind="sheet">
          <button aria-label="Close" onClick={() => toggle(false)}>
            <X />
          </button>
          {[styles, shapes, colors].map((group, i) => (
            <fieldset key={i}>
              <legend>{["Style", "Shape", "Color"][i]}</legend>
              {group.map((v) => (
                <button
                  key={v}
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
