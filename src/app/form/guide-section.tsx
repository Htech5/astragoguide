interface Props {
  embedUrl: string | null;
  pdfUrl: string;
  pdfName: string;
}

export function GuideSection({ embedUrl, pdfUrl, pdfName }: Props) {
  return (
    <section className="panel">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[color:var(--line)] px-4 py-3 sm:px-5">
        <div>
          <p className="label-caps">Sebelum mulai</p>
          <h2 className="mt-1 font-display text-[17px] font-semibold">Panduan pemeriksaan</h2>
        </div>

        {pdfUrl ? (
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-base btn-secondary"
            title={pdfName || undefined}
          >
            Unduh PDF
          </a>
        ) : (
          <span className="text-xs ink-muted">PDF belum diunggah admin</span>
        )}
      </div>

      <div className="p-4 sm:p-5">
        {embedUrl ? (
          <div className="aspect-video w-full overflow-hidden border border-[color:var(--line)]">
            <iframe
              src={embedUrl}
              title="Video panduan Siap Jalan Check"
              loading="lazy"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          </div>
        ) : (
          <div className="flex items-center gap-4 border border-dashed border-[color:var(--line-strong,var(--line))] px-4 py-6">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 shrink-0 fill-[color:var(--color-astra-500)]">
              <path d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.9 4.8 12 4.8 12 4.8s-5.9 0-7.6.4a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 4.8 2.8 2.8 0 0 0 2 2c1.7.4 7.6.4 7.6.4s5.9 0 7.6-.4a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-4.8ZM10 15.2V8.8l5.2 3.2L10 15.2Z" />
            </svg>
            <p className="text-sm ink-muted">
              Video panduan belum diatur admin. Lanjutkan pengisian seperti biasa.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
