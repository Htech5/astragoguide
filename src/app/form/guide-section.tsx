import { Flipbook } from "./flipbook";

export function GuideSection() {
  return (
    <section className="panel">
      <div className="border-b border-[color:var(--line)] px-4 py-3 sm:px-5">
        <p className="label-caps">Sebelum mulai</p>
        <h2 className="mt-1 font-display text-[17px] font-semibold">Panduan pemeriksaan</h2>
      </div>

      <div className="flex flex-col gap-5 p-4 sm:p-5">
        <Flipbook />

        <div className="aspect-video w-full overflow-hidden border border-[color:var(--line)]">
          <video
            src="/guide-video.mp4"
            controls
            preload="metadata"
            className="h-full w-full"
          />
        </div>
      </div>
    </section>
  );
}
