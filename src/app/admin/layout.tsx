import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { getSession } from "@/lib/session";
import { AdminNav } from "./admin-nav";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/form");

  return (
    <div className="flex min-h-[100dvh] flex-col lg:flex-row">
      <aside className="bg-[color:var(--color-astra-900)] text-white lg:w-60 lg:shrink-0 lg:rounded-r-[var(--radius-lg)]">
        <div className="flex items-center gap-4 px-4 py-3 lg:flex-col lg:items-stretch lg:gap-6 lg:px-5 lg:py-5">
          <BrandLogo variant="gelap" height={22} withText={false} />
          <AdminNav />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[color:var(--line)] bg-[color:var(--surface)] px-4 py-2.5 sm:px-6">
          <span className="text-xs ink-muted">
            Administrator ·{" "}
            <span className="font-medium text-[color:var(--ink)]">{session.username}</span>
          </span>
          <form action="/logout" method="post">
            <button type="submit" className="btn-base btn-secondary px-3 py-1.5 text-[13px]">
              Keluar
            </button>
          </form>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
