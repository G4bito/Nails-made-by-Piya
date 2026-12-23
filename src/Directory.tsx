import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ArrowLeft, ArrowRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Photo } from "./common";
import { ordered, pad } from "./model";
import { usePublic } from "./usePublic";

export function Directory({ home = false }: { home?: boolean }) {
  const { collections, works } = usePublic(),
    rail = useRef<HTMLDivElement>(null),
    drag = useRef([0, 0]),
    moved = useRef(false),
    reduce = useReducedMotion();
  const [index, pick] = useState(0),
    [progress, set] = useState(0);
  const entries = collections.map((c) => ({
    ...c,
    items: ordered(c.ids, works),
  }));
  const selected = entries[index] ?? entries[0];
  function shift(by: number) {
    const el = rail.current;
    if (el)
      el.scrollBy({
        left:
          by * ((el.children[1] as HTMLElement)?.offsetLeft || el.clientWidth),
        behavior: reduce ? "instant" : "smooth",
      });
  }
  return (
    <section className={home ? "blockpad series" : "page series-index"}>
      <small>
        {home ? "02 / Collections" : "Curated series"}
        {works.some((w) => w.demo) && " · Includes samples"}
      </small>
      <div className="section-title">
        <h2>
          The <em>Collections</em>
        </h2>
        {home && (
          <div className="rail-actions">
            <button
              className="round"
              aria-label="Previous collections"
              disabled={progress <= 0}
              onClick={() => shift(-1)}
            >
              <ArrowLeft />
            </button>
            <button
              className="round"
              aria-label="Next collections"
              disabled={progress >= 0.995}
              onClick={() => shift(1)}
            >
              <ArrowRight />
            </button>
          </div>
        )}
      </div>
      <div className={home ? "strip-wrap" : "index-wrap"}>
        <div
          className={home ? "rail" : "directory"}
          ref={rail}
          onPointerDown={(e) => {
            moved.current = false;
            drag.current = [e.clientX, e.currentTarget.scrollLeft];
          }}
          onPointerMove={(e) => {
            if (home && e.pointerType === "mouse" && e.buttons === 1) {
              const dx = drag.current[0] - e.clientX;
              if (Math.abs(dx) > 5) {
                moved.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                e.currentTarget.scrollLeft = drag.current[1] + dx;
              }
            }
          }}
          onScroll={(e) => {
            const el = e.currentTarget;
            set(el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth));
          }}
        >
          {entries.map((c, i) => (
            <Link
              draggable={false}
              onClick={(e) => {
                if (home && moved.current && e.detail) e.preventDefault();
              }}
              key={c.id}
              to={"/collections/" + c.id}
              onPointerEnter={() => pick(i)}
              onFocus={() => pick(i)}
              className={!home && index === i ? "current" : ""}
            >
              <div className="cover">
                <Photo
                  photo={c.items[0].images[0]}
                  focus={c.items[0].focus}
                  alt={c.name}
                />
              </div>
              <div className="series-name">
                <small>{pad(i + 1)}</small>
                <div>
                  <h3>{c.name}</h3>
                  {c.description && <p>{c.description}</p>}
                </div>
                <span>
                  {c.items.length} {c.items.length === 1 ? "set" : "sets"}
                </span>
                <ArrowUpRight />
              </div>
            </Link>
          ))}
        </div>
        {!home && selected && (
          <Link
            className="index-photo"
            aria-label={"Open " + selected.name}
            to={"/collections/" + selected.id}
          >
            <AnimatePresence initial={false}>
              <motion.div
                key={selected.id}
                exit={{ opacity: reduce ? 0 : 1 }}
                initial={reduce ? false : { clipPath: "inset(0 0 100% 0)" }}
                animate={{ clipPath: "inset(0 0 0% 0)" }}
                transition={{
                  duration: reduce ? 0 : 0.46,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <Photo
                  photo={selected.items[0].images[0]}
                  focus={selected.items[0].focus}
                  alt={selected.name}
                  full
                />
              </motion.div>
            </AnimatePresence>
          </Link>
        )}
      </div>
      {home && (
        <div className="rail-foot">
          <div className="meter">
            <div style={{ width: 25 + 75 * progress + "%" }} />
          </div>
          <Link className="line" to="/collections">
            All Collections <ArrowUpRight />
          </Link>
        </div>
      )}
      {!entries.length && <p>No published collections yet.</p>}
    </section>
  );
}
