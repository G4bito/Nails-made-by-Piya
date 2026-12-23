import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { ArrowRight, ArrowLeft, ArrowUpRight, Pause, Play } from "lucide-react";
import { type PortfolioWork, type WebsiteSettings, pad } from "./model";
import { Photo } from "./common";

export function Hero({
  slides,
  settings: s,
  obscured,
}: {
  obscured: boolean;
  slides: PortfolioWork[];
  settings: WebsiteSettings;
}) {
  const loc = useLocation(),
    section = useRef<HTMLElement>(null),
    strip = useRef<HTMLDivElement>(null),
    visible = useInView(section),
    reduce = useReducedMotion();
  const [index, setIndex] = useState(0),
    [paused, pause] = useState(false),
    [held, hold] = useState(false),
    [background, setBackground] = useState(document.hidden);
  const touch = useRef([0, 0]),
    n = slides.length,
    active = index % (n || 1),
    current = slides[active];
  const [manual, setManual] = useState(false);
  const stopped = paused || (!!reduce && !manual);
  const playing =
    n > 1 && visible && !stopped && !held && !background && !obscured;
  const { scrollYProgress } = useScroll({
    target: section,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "10%"]);
  useEffect(() => {
    const listener = () => setBackground(document.hidden);
    document.addEventListener("visibilitychange", listener);
    return () => document.removeEventListener("visibilitychange", listener);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(
      () => setIndex((active + 1) % n),
      s.seconds * 1000,
    );
    return () => clearTimeout(timer);
  }, [active, playing, n, s.seconds]);
  useEffect(() => {
    const rail = strip.current,
      el = rail?.children[active] as HTMLElement;
    if (rail && el && rail.scrollWidth > rail.clientWidth)
      rail.scrollTo({
        left: el.offsetLeft - (rail.clientWidth - el.offsetWidth) / 2,
        behavior: reduce ? "instant" : "smooth",
      });
  }, [active, reduce]);
  const step = (by: number) => setIndex((active + n + by) % (n || 1));
  return (
    <section
      className="hero"
      ref={section}
      aria-label="Featured nail designs"
      aria-roledescription="carousel"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      onTouchStart={(e) => {
        const a = e.touches[0];
        touch.current = [a.clientX, a.clientY];
        hold(true);
      }}
      onTouchCancel={() => hold(false)}
      onTouchEnd={(e) => {
        const a = e.changedTouches[0],
          dx = a.clientX - touch.current[0];
        if (
          Math.abs(dx) > 42 &&
          Math.abs(dx) > Math.abs(a.clientY - touch.current[1]) * 1.4
        )
          step(dx < 0 ? 1 : -1);
        hold(false);
      }}
    >
      <motion.div
        className="hero-art"
        style={{ y: reduce ? 0 : y }}
        aria-hidden="true"
      >
        {slides.map((w, i) => (
          <div className={"slide " + (i === active ? "show" : "")} key={w.id}>
            {(i === active ||
              i === (active + 1) % n ||
              i === (active + n - 1) % n) && (
              <Photo
                full
                photo={w.images[0]}
                focus={w.focus}
                alt=""
                eager={i === active}
              />
            )}
          </div>
        ))}
      </motion.div>
      <div className="veil" />
      {current && (
        <Link
          className="open-slide"
          to={"/work/" + current.slug}
          state={{ background: loc, sequence: slides.map((w) => w.id) }}
          aria-label={"View " + current.title}
        />
      )}
      <div className="identity">
        <small>
          {s.subtitle}
          {current?.demo && " · Sample"}
        </small>
        <h1>
          <span>{s.heading}</span> <i>{s.name}</i>
        </h1>
        <Link to="/gallery" className="explore">
          Explore Works <ArrowUpRight />
        </Link>
      </div>
      {current && (
        <div className="hero-base">
          {n > 1 && (
            <div
              className="strip"
              ref={strip}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
            >
              {slides.map((w, i) => (
                <button
                  key={w.id}
                  aria-pressed={active === i}
                  aria-label={"Show " + w.title}
                  onClick={() => setIndex(i)}
                >
                  <Photo
                    photo={w.images[0]}
                    alt=""
                    focus={w.focus}
                    eager={i < 5}
                  />
                </button>
              ))}
            </div>
          )}
          <div className="controls">
            <Link
              to={"/work/" + current.slug}
              state={{ background: loc, sequence: slides.map((w) => w.id) }}
              className="work-link"
              key={current.id}
            >
              <span>{current.title}</span>
              <ArrowUpRight />
            </Link>
            {n > 1 && (
              <>
                <div className="timer">
                  <button
                    onClick={() => {
                      pause(!stopped);
                      setManual(true);
                    }}
                    aria-label={stopped ? "Play" : "Pause"}
                  >
                    {stopped ? <Play /> : <Pause />}
                  </button>
                  {pad(active + 1)}
                  <span>
                    <span
                      key={active + "-" + playing}
                      style={{
                        animationDuration: s.seconds + "s",
                        animationPlayState: playing ? "running" : "paused",
                      }}
                    />
                  </span>
                  {pad(n)}
                </div>
                <button
                  className="round"
                  aria-label="Previous slide"
                  onClick={() => step(-1)}
                >
                  <ArrowLeft />
                </button>
                <button
                  className="round"
                  aria-label="Next slide"
                  onClick={() => step(1)}
                >
                  <ArrowRight />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
