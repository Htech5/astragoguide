import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { youtubeEmbedUrl } from "@/lib/youtube";
import { FormWizard } from "./form-wizard";
import { GuideSection } from "./guide-section";

export const metadata = { title: "Form Siap Jalan Check" };

export default async function FormPage() {
  const session = await getSession();
  if (!session) redirect("/login");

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
    <>
      <AppHeader username={session.username} subtitle="Siap Jalan Check" />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 pb-16 sm:px-6 sm:py-8">
        <div className="flex flex-col gap-5 sm:gap-6">
          <GuideSection
            embedUrl={youtubeEmbedUrl(settings.guideVideoUrl)}
            pdfUrl={settings.guidePdfUrl}
            pdfName={settings.guidePdfName}
          />
          <FormWizard
            questions={questions}
            branches={branches}
            tempThresholds={settings.temp}
          />
        </div>
      </main>
    </>
  );
}
