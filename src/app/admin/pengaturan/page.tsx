import { ActionForm, SubmitButton } from "@/components/action-form";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { youtubeEmbedUrl } from "@/lib/youtube";
import {
  changeAdminPassword,
  deletePdf,
  resetEmployeePassword,
  saveThresholds,
  saveVideoUrl,
} from "./actions";
import { PasswordField } from "@/components/password-field";
import { PdfUpload } from "./pdf-upload";

export const metadata = { title: "Pengaturan" };

const INPUT = "field text-[14px]";

export default async function SettingsPage() {
  const [settings, audits] = await Promise.all([
    getSettings(),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { user: { select: { username: true } } },
    }),
  ]);

  const embed = youtubeEmbedUrl(settings.guideVideoUrl);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="display-2">Pengaturan</h1>
        <p className="text-sm ink-muted">
          Semua perubahan dicatat beserta nama admin dan waktunya.
        </p>
      </div>

      <section className="panel p-4">
        <h2 className="label-caps mb-3">Video panduan</h2>
        <ActionForm action={saveVideoUrl} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 label-caps">
            URL YouTube (format watch, youtu.be, atau embed)
            <input
              name="videoUrl"
              defaultValue={settings.guideVideoUrl}
              placeholder="https://www.youtube.com/watch?v=..."
              className={INPUT}
            />
          </label>
          <SubmitButton className="self-start">Simpan video</SubmitButton>
        </ActionForm>

        {embed && (
          <div className="mt-4 aspect-video w-full max-w-xl overflow-hidden ">
            <iframe
              src={embed}
              title="Pratinjau video panduan"
              loading="lazy"
              allowFullScreen
              className="h-full w-full border-0"
            />
          </div>
        )}
      </section>

      <section className="panel p-4">
        <h2 className="label-caps mb-3">File panduan (PDF)</h2>
        <PdfUpload currentName={settings.guidePdfName} />
        {settings.guidePdfUrl && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <a
              href={settings.guidePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-[color:var(--color-astra-500)] underline"
            >
              Buka file saat ini
            </a>
            <ActionForm action={deletePdf}>
              <SubmitButton variant="danger">Hapus file</SubmitButton>
            </ActionForm>
          </div>
        )}
      </section>

      <section className="panel p-4">
        <h2 className="label-caps mb-3">Ambang status</h2>
        <ActionForm action={saveThresholds} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Labeled label="VRC hijau minimal (%)">
            <input
              name="vrcGreen"
              type="number"
              step="0.1"
              defaultValue={settings.vrc.greenPercent}
              className={INPUT}
            />
          </Labeled>
          <Labeled label="VRC kuning minimal (%)">
            <input
              name="vrcYellow"
              type="number"
              step="0.1"
              defaultValue={settings.vrc.yellowPercent}
              className={INPUT}
            />
          </Labeled>
          <Labeled label="FIT-CHECK hijau minimal (skor)">
            <input
              name="fitGreen"
              type="number"
              defaultValue={settings.fit.greenScore}
              className={INPUT}
            />
          </Labeled>
          <Labeled label="FIT-CHECK kuning minimal (skor)">
            <input
              name="fitYellow"
              type="number"
              defaultValue={settings.fit.yellowScore}
              className={INPUT}
            />
          </Labeled>
          <Labeled label="Suhu normal bawah (°C)">
            <input
              name="tempNormalMin"
              type="number"
              step="0.1"
              defaultValue={settings.temp.normalMin}
              className={INPUT}
            />
          </Labeled>
          <Labeled label="Suhu normal atas (°C)">
            <input
              name="tempNormalMax"
              type="number"
              step="0.1"
              defaultValue={settings.temp.normalMax}
              className={INPUT}
            />
          </Labeled>
          <Labeled label="Batas bawah ambang (°C)">
            <input
              name="tempWarnLowMin"
              type="number"
              step="0.1"
              defaultValue={settings.temp.warnLowMin}
              className={INPUT}
            />
          </Labeled>
          <Labeled label="Batas demam (°C)">
            <input
              name="tempFeverMin"
              type="number"
              step="0.1"
              defaultValue={settings.temp.feverMin}
              className={INPUT}
            />
          </Labeled>
          <div className="sm:col-span-2">
            <SubmitButton >Simpan ambang</SubmitButton>
          </div>
        </ActionForm>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="panel p-4">
          <h2 className="label-caps mb-3">Ganti password admin</h2>
          <ActionForm action={changeAdminPassword} className="flex flex-col gap-3">
            <PasswordField name="current" label="Password lama" required />
            <PasswordField
              name="password"
              label="Password baru (minimal 8 karakter)"
              autoComplete="new-password"
              required
              minLength={8}
            />
            <PasswordField
              name="confirm"
              label="Ulangi password baru"
              autoComplete="new-password"
              required
              minLength={8}
            />
            <SubmitButton className="self-start">Ganti password</SubmitButton>
          </ActionForm>
        </section>

        <section className="panel p-4">
          <h2 className="label-caps mb-3">Reset password akun karyawan</h2>
          <ActionForm action={resetEmployeePassword} className="flex flex-col gap-3">
            <PasswordField
              name="password"
              label="Password baru (minimal 8 karakter)"
              autoComplete="new-password"
              required
              minLength={8}
            />
            <PasswordField
              name="confirm"
              label="Ulangi password baru"
              autoComplete="new-password"
              required
              minLength={8}
            />
            <SubmitButton variant="secondary">Reset password karyawan</SubmitButton>
          </ActionForm>
        </section>
      </div>

      <section className="panel p-4">
        <h2 className="label-caps mb-3">Riwayat perubahan terakhir</h2>
        {audits.length === 0 ? (
          <p className="text-sm ink-muted">Belum ada perubahan tercatat.</p>
        ) : (
          <ul className="divide-y divide-[color:var(--line)] text-sm">
            {audits.map((log) => (
              <li key={log.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span className="font-semibold text-[color:var(--ink)]">{log.action}</span>
                <span className="text-xs ink-muted">
                  {log.user?.username ?? "sistem"} ·{" "}
                  {new Intl.DateTimeFormat("id-ID", {
                    dateStyle: "short",
                    timeStyle: "short",
                    timeZone: "Asia/Jakarta",
                  }).format(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 label-caps">
      {label}
      {children}
    </label>
  );
}
