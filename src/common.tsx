import { Save } from "./Saved";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  repo,
  type PortfolioImage,
  type PortfolioWork,
  useArchive,
  toast,
  pad,
} from "./model";
import {
  X,
  ArrowLeft,
  ArrowRight,
  Share2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
export function Photo({
  photo,
  alt,
  full = false,
  focus,
  eager = false,
}: {
  photo: PortfolioImage;
  alt: string;
  full?: boolean;
  focus?: string;
  eager?: boolean;
}) {
  const [url, set] = useState(""),
    [error, fail] = useState(false);
  useEffect(() => {
    fail(false);
    set("");
    if (photo.full) return;
    let live = true,
      src = "";
    repo
      .readImage(photo.id)
      .then((blob) => {
        if (live && blob) {
          src = URL.createObjectURL(full ? blob.full : blob.thumb);
          set(src);
        } else if (live) fail(true);
      })
      .catch(() => fail(true));
    return () => {
      live = false;
      if (src) URL.revokeObjectURL(src);
    };
  }, [photo, full]);
  return error ? (
    <span>Photograph unavailable</span>
  ) : (
    <img
      style={{ objectPosition: focus, aspectRatio: photo.ratio }}
      loading={full || eager ? "eager" : "lazy"}
      src={url || (full ? photo.full : photo.thumb) || undefined}
      alt={alt}
      onError={() => fail(true)}
    />
  );
}
export function Modal({
  children,
  close,
  kind = "",
}: {
  children: ReactNode;
  close: () => void;
  kind?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!,
      old = document.body.style.overflow;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      aria-label={kind || "Confirm action"}
      className={kind}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>{children}</section>
    </dialog>
  );
}
export function Viewer({
  w,
  close,
  preview = false,
  next,
}: {
  w: PortfolioWork;
  close: () => void;
  preview?: boolean;
  next?: () => void;
}) {
  const [i, index] = useState(0),
    [zoom, set] = useState(1),
    [hidden, hide] = useState(false),
    [pos, pan] = useState([0, 0]),
    start = useRef([0, 0, 0, 1]),
    last = useRef(0);
  const n = w.images.length,
    cat = useArchive().data!.categories.find(
      (c) => c.id === w.category && c.visible,
    );
  function move(by: number) {
    index((j) => (j + n + by) % n);
    set(1);
    pan([0, 0]);
  }
  function toggle() {
    set(zoom === 1 ? 2 : 1);
    pan([0, 0]);
    hide(false);
  }
  async function share() {
    const url = location.origin + "/work/" + w.slug;
    try {
      if (navigator.share) await navigator.share({ url, title: w.title });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copied.", "info");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        window.prompt("Copy this link", url);
    }
  }
  return (
    <Modal kind="viewer" close={close}>
      <div
        className={hidden ? "conceal" : ""}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") move(1);
          if (e.key === "ArrowLeft") move(-1);
        }}
      >
        <div className="tools">
          <button aria-label="Close viewer" onClick={close}>
            <X />
          </button>
          <span>
            {pad(i + 1)} / {pad(n)}
          </span>
          {!preview && <Save work={w} />}
          <button aria-label="Zoom" onClick={toggle}>
            {zoom > 1 ? <ZoomOut /> : <ZoomIn />}
          </button>
          {!preview && (
            <button onClick={share} aria-label="Share">
              <Share2 />
            </button>
          )}
        </div>
        <div
          className="stage"
          onClick={() => {
            if (Date.now() - last.current < 330) toggle();
            else hide(!hidden);
            last.current = Date.now();
          }}
          onTouchStart={(e) => {
            const [a, b] = Array.from(e.touches);
            start.current = [
              a.clientX,
              a.clientY,
              b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0,
              zoom,
            ];
          }}
          onTouchMove={(e) => {
            const [a, b] = Array.from(e.touches),
              [x, y, d, z] = start.current;
            if (b && d)
              set(
                Math.min(
                  5,
                  Math.max(
                    1,
                    (z *
                      Math.hypot(
                        a.clientX - b.clientX,
                        a.clientY - b.clientY,
                      )) /
                      d,
                  ),
                ),
              );
            else if (zoom > 1) {
              pan(([u, v]) => [u + a.clientX - x, v + a.clientY - y]);
              start.current = [a.clientX, a.clientY, 0, z];
            }
          }}
          onTouchEnd={(e) => {
            if (zoom === 1) {
              pan([0, 0]);
              const dx = e.changedTouches[0].clientX - start.current[0];
              if (!start.current[2] && Math.abs(dx) > 45) move(dx < 0 ? 1 : -1);
            }
          }}
          onPointerMove={(e) => {
            if (e.pointerType === "mouse" && zoom > 1)
              pan([
                (innerWidth / 2 - e.clientX) * (zoom - 1),
                (innerHeight / 2 - e.clientY) * (zoom - 1),
              ]);
          }}
        >
          <div
            key={i}
            style={{
              transform:
                "translate(" +
                pos[0] +
                "px," +
                pos[1] +
                "px) scale(" +
                zoom +
                ")",
            }}
          >
            <Photo photo={w.images[i]} alt={w.title} full />
          </div>
        </div>
        {n > 1 && (
          <div className="prevnext">
            <button aria-label="Previous photo" onClick={() => move(-1)}>
              <ArrowLeft />
            </button>
            <button aria-label="Next photo" onClick={() => move(1)}>
              <ArrowRight />
            </button>
          </div>
        )}
        <div className="caption">
          {next && (
            <button className="next-design" onClick={next}>
              Next design <ArrowRight />
            </button>
          )}
          <h3>{w.title}</h3>
          {cat?.name} · {w.id} {w.demo && " · Sample"}
          {w.description && <p>{w.description}</p>}
        </div>
      </div>
    </Modal>
  );
}
