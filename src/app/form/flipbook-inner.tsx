"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { Spinner } from "@/components/spinner";
import HTMLFlipBookImpl from "react-pageflip";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
// react-pageflip ships no built CSS of its own; without this the page-flip
// library's absolute-position layout never applies and pages just stack in flow.
import "page-flip/src/Style/stPageFlip.css";

// ponytail: vendored from node_modules/pdfjs-dist/build/pdf.worker.min.mjs,
// must match this version exactly. Re-copy after bumping react-pdf/pdfjs-dist.
pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

// ponytail: react-pageflip types every setting as required even though the
// component defaults them all internally. Cast instead of hand-listing 20 props.
const HTMLFlipBook = HTMLFlipBookImpl as unknown as React.ComponentType<
  Record<string, unknown> & { children: React.ReactNode }
>;

const PDF_URL = "/guide.pdf";
const PAGE_WIDTH = 300;
const PAGE_HEIGHT = 424; // rasio kertas A4
const MIN_WIDTH = 240;
const MAX_WIDTH = 480;
const MIN_HEIGHT = Math.round((MIN_WIDTH / PAGE_WIDTH) * PAGE_HEIGHT);
const MAX_HEIGHT = Math.round((MAX_WIDTH / PAGE_WIDTH) * PAGE_HEIGHT);

// page-flip reports its own computed size back through init/update:
// {width, height, pageWidth}. `width` is always pageWidth*2, even in
// single-page/portrait mode (which centers the lone page inside that
// reserved double width on its own) — not what we want for our container,
// which stays plain responsive CSS instead. `pageWidth` is exactly the real
// per-page box size though, and <Page> needs that exact value or it renders
// smaller/larger than its box, throwing off where the fold visually lines up
// with the page edge.
interface InitEvent {
  object: { getBoundsRect: () => { height: number; pageWidth: number } };
}
interface FlipEvent {
  data: number;
}

// Rendering every page as a live PDF canvas all at once overloads the
// compositor once a guide runs to dozens of pages — but rendering them one at
// a time in the background, never un-rendering what's already done, gets
// everything ready without that spike. RENDER_RADIUS still renders around
// wherever the reader currently is immediately, in case they jump ahead of
// the background pass; PRELOAD_INTERVAL_MS paces the background pass itself.
const RENDER_RADIUS = 3;
const PRELOAD_INTERVAL_MS = 120;

// react-pageflip watches `children` BY REFERENCE and destroys + rebuilds its
// whole internal DOM whenever that reference changes — which raced react-pdf
// mid-render (caught it leaving a fully-sized canvas stuck `visibility:
// hidden`, i.e. a page that's "there" but never shows) and separately hung
// the tab mid-flip-animation in earlier testing. So which pages currently
// have a canvas must NOT change the `pages` array itself — it's read fresh
// from context inside each slot instead, leaving the array (and the reinit
// it triggers) untouched by every flip.
const WindowContext = createContext({ page: 0, readyUpTo: 0 });

function PdfPageSlot({
  index,
  renderWidth,
  onRendered,
}: {
  index: number;
  renderWidth: number;
  onRendered?: () => void;
}) {
  const { page, readyUpTo } = useContext(WindowContext);
  const inWindow = index <= readyUpTo || Math.abs(index - page) <= RENDER_RADIUS;
  return inWindow ? (
    <Page
      pageNumber={index + 1}
      width={renderWidth}
      loading={null}
      onRenderSuccess={onRendered}
      onRenderError={onRendered}
    />
  ) : null;
}

export function Flipbook() {
  const [numPages, setNumPages] = useState(0);
  const [error, setError] = useState(false);
  const [height, setHeight] = useState(PAGE_HEIGHT);
  const [renderWidth, setRenderWidth] = useState(PAGE_WIDTH);
  const [page, setPage] = useState(0);
  // Flipping fast (tapping repeatedly, or a held swipe) changes `page` once
  // per page turned. If the render window followed it instantly, pages at
  // the edge of the window would mount/unmount/remount within milliseconds,
  // which was thrashing pdf.js's single render queue badly enough to leave
  // a canvas permanently stuck `visibility: hidden` — a page that's there
  // but never shows. Only commit to the window once flipping has paused.
  const [windowPage, setWindowPage] = useState(0);
  // Climbs from 0 to numPages-1, one page every PRELOAD_INTERVAL_MS, and
  // never goes back down — each page mounts at most once, so this never
  // re-triggers the mount/unmount thrashing above.
  const [readyUpTo, setReadyUpTo] = useState(RENDER_RADIUS);
  // Loading the guide has three separate phases — the JS chunk, the PDF's
  // page count, then the cover's own canvas render — and giving each its own
  // indicator meant visible hand-offs between them (appear, blink, appear).
  // One overlay covers all three instead: it stays up until the cover is
  // actually painted, with the book held invisible (not display:none, which
  // would stop page-flip from measuring) underneath until then.
  const [coverPainted, setCoverPainted] = useState(false);
  const markCoverPainted = useCallback(() => setCoverPainted(true), []);

  const syncLayout = (e: InitEvent) => {
    const rect = e.object.getBoundsRect();
    // page-flip derives these from its own element's measured box, which can
    // still be 0 if it measures before its inline min-height lands. Taking a
    // 0 here would collapse the container permanently, so keep the defaults
    // until a real measurement shows up (a later onUpdate always brings one).
    if (rect.height > 0) setHeight(rect.height);
    if (rect.pageWidth > 0) setRenderWidth(Math.round(rect.pageWidth));
  };

  useEffect(() => {
    const id = setTimeout(() => setWindowPage(page), 200);
    return () => clearTimeout(id);
  }, [page]);

  // Safety net: if the cover never reports back (a render that errors in a way
  // react-pdf swallows, say), reveal the book anyway rather than sit behind a
  // spinner forever.
  useEffect(() => {
    if (numPages === 0 || coverPainted) return;
    const id = setTimeout(() => setCoverPainted(true), 2500);
    return () => clearTimeout(id);
  }, [numPages, coverPainted]);

  useEffect(() => {
    if (numPages === 0 || readyUpTo >= numPages - 1) return;
    const id = setTimeout(() => setReadyUpTo((n) => Math.min(n + 1, numPages - 1)), PRELOAD_INTERVAL_MS);
    return () => clearTimeout(id);
  }, [numPages, readyUpTo]);

  // Memoized on page count/size ONLY — never on `page` — so the array
  // react-pageflip watches stays referentially stable across every flip.
  // Each div must stay a plain host element: react-pageflip clones it and
  // attaches its own ref directly, which silently breaks on a custom
  // component (refs don't forward without forwardRef).
  const pages = useMemo(
    () =>
      Array.from({ length: numPages }, (_, i) => (
        <div
          key={i}
          className="overflow-hidden bg-white"
          style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT }}
        >
          <PdfPageSlot
            index={i}
            renderWidth={renderWidth}
            onRendered={i === 0 ? markCoverPainted : undefined}
          />
        </div>
      )),
    [numPages, renderWidth, markCoverPainted],
  );

  if (error) {
    return <p className="p-6 text-sm ink-muted">Gagal memuat panduan PDF.</p>;
  }

  return (
    <div className="relative mx-auto w-full overflow-hidden" style={{ height }}>
      {!coverPainted && (
        <div className="absolute inset-0 z-40 flex items-center justify-center">
          <Spinner label="Memuat panduan…" className="size-6" />
        </div>
      )}

      <div className={coverPainted ? "" : "invisible"}>
        <Document
          file={PDF_URL}
          onLoadSuccess={({ numPages }) => setNumPages(numPages)}
          onLoadError={() => setError(true)}
          loading={null}
        >
          {numPages > 0 && (
            <div
              className="relative mx-auto w-full overflow-hidden bg-[color:var(--surface-sunken)]"
              style={{ height }}
            >
              {/* On the cover (page 0), two-page mode leaves the left "verso"
                  slot blank (the cover is a single hard page, physically on the
                  right). Sits behind the library's own items in DOM/stacking
                  order, so it only shows through where the book itself draws
                  nothing — and reappears if the user flips back to the cover. */}
              {page === 0 && (
                <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-1/2 items-center justify-center sm:flex">
                  <p className="flex animate-pulse items-center gap-2 rounded-full border border-[color:var(--line)] bg-white px-4 py-2 text-sm font-medium text-[color:var(--ink)] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.15)]">
                    Klik buku untuk membuka
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="size-4 shrink-0 text-[color:var(--color-astra-500)]"
                    >
                      <path
                        d="M9 5l7 7-7 7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </p>
                </div>
              )}

              <WindowContext.Provider value={{ page: windowPage, readyUpTo }}>
                <HTMLFlipBook
                  width={PAGE_WIDTH}
                  height={PAGE_HEIGHT}
                  size="stretch"
                  minWidth={MIN_WIDTH}
                  maxWidth={MAX_WIDTH}
                  minHeight={MIN_HEIGHT}
                  maxHeight={MAX_HEIGHT}
                  showCover
                  className="mx-auto"
                  onInit={syncLayout}
                  onUpdate={syncLayout}
                  onFlip={(e: FlipEvent) => setPage(e.data)}
                >
                  {pages}
                </HTMLFlipBook>
              </WindowContext.Provider>
            </div>
          )}
        </Document>
      </div>
    </div>
  );
}
