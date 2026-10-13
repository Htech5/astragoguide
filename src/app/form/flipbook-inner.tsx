"use client";

import { useMemo, useState } from "react";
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

// Rendering every page as a live PDF canvas up front overloads the compositor
// once a guide runs to dozens of pages (page-flip only ever shows 1-2 at a
// time anyway) — only the pages near the current one get a real canvas; the
// rest stay empty placeholders until flipped near.
const RENDER_WINDOW = 6;

export function Flipbook() {
  const [numPages, setNumPages] = useState(0);
  const [error, setError] = useState(false);
  const [height, setHeight] = useState(PAGE_HEIGHT);
  const [renderWidth, setRenderWidth] = useState(PAGE_WIDTH);
  const [page, setPage] = useState(0);

  const syncLayout = (e: InitEvent) => {
    const rect = e.object.getBoundsRect();
    setHeight(rect.height);
    setRenderWidth(Math.round(rect.pageWidth));
  };

  // react-pageflip watches `children` BY REFERENCE and reinitializes the
  // whole book (even mid-flip-animation) whenever that reference changes.
  // An inline Array.from(...) is a new array every render, so an unrelated
  // state update elsewhere (e.g. `opened` on flip) was forcing a reinit
  // right as a flip was animating and hanging the tab. Memoized so only a
  // real page-count or size change produces a new array.
  // Snapped to fixed buckets (not slid to follow `page` every flip) so the
  // window — and the react-pageflip reinit it triggers — only changes once
  // every RENDER_WINDOW pages instead of on every single flip.
  const windowStart = Math.max(
    0,
    Math.min(Math.floor(page / RENDER_WINDOW) * RENDER_WINDOW, numPages - RENDER_WINDOW),
  );
  const pages = useMemo(
    () =>
      Array.from({ length: numPages }, (_, i) => {
        const inWindow = i >= windowStart && i < windowStart + RENDER_WINDOW;
        return (
          <div
            key={i}
            className="overflow-hidden bg-white"
            style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT }}
          >
            {inWindow && <Page pageNumber={i + 1} width={renderWidth} />}
          </div>
        );
      }),
    [numPages, renderWidth, windowStart],
  );

  if (error) {
    return <p className="p-6 text-sm ink-muted">Gagal memuat panduan PDF.</p>;
  }

  return (
    <Document
      file={PDF_URL}
      onLoadSuccess={({ numPages }) => setNumPages(numPages)}
      onLoadError={() => setError(true)}
      loading={
        <div className="flex justify-center p-6">
          <Spinner label="Memuat panduan…" className="size-6" />
        </div>
      }
    >
      {numPages > 0 && (
        <div
          className="relative mx-auto w-full overflow-hidden bg-[color:var(--surface-sunken)]"
          style={{ height }}
        >
          {/* On the cover (page 0), two-page mode leaves the left "verso" slot
              blank (the cover is a single hard page, physically on the right).
              Sits behind the library's own items in DOM/stacking order, so it
              only shows through where the book itself draws nothing — and
              reappears if the user flips back to the cover. */}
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
        </div>
      )}
    </Document>
  );
}
