import Link from "next/link";
import { FormWizard } from "@/app/form/form-wizard";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Pratinjau Form" };

export default async function PreviewPage() {
  const [questions, branches, settings] = await Promise.all([
    prisma.question.findMany({
      where: { isActive: true },
      orderBy: [{ section: "asc" }, { sortOrder: "asc" }],
      select: {
        id: true,
        section: true,
        text: true,
        howToCheck: true,
        label2: true,
        label1: true,
        label0: true,
        isCritical: true,
      },
    }),
    prisma.branch.findMany({
      where: { isActive: true },
      orderBy: [{ city: "asc" }, { name: "asc" }],
      select: { id: true, name: true, city: true },
    }),
    getSettings(),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="display-2">Pratinjau form</h1>
          <p className="text-sm ink-muted">
            Tampilan form dengan pertanyaan terbaru. Pengiriman dinonaktifkan.
          </p>
        </div>
        <Link
          href="/admin/pertanyaan"
          className="btn-base btn-secondary"
        >
          Kembali ke CMS
        </Link>
      </div>

      <div className="mx-auto w-full max-w-3xl">
        <FormWizard
          questions={questions}
          branches={branches}
          tempThresholds={settings.temp}
          preview
        />
      </div>
    </div>
  );
}
