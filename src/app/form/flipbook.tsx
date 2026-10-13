"use client";

import dynamic from "next/dynamic";

// react-pdf touches `document` at module-eval time, which breaks server
// rendering. Load it only in the browser.
//
// No `loading` fallback here on purpose: flipbook-inner's own <Document
// loading> already covers the whole wait (JS chunk + the PDF itself, which
// is the slow part on a real network). Giving this its own separate spinner
// too meant two different component instances with visually-identical
// markup handing off to each other — on a real connection, slow enough to
// see as "appears, flickers back to loading, appears again".
export const Flipbook = dynamic(() => import("./flipbook-inner").then((m) => m.Flipbook), {
  ssr: false,
});
