import Link from "next/link";
import { FinalBadge, RagBadge } from "@/components/status-badge";
import { buildWhere, filtersToQuery, parseFilters } from "@/lib/admin-filters";
import { prisma } from "@/lib/db";
import { FINAL_LABEL, FIT_LABEL, VRC_LABEL } from "@/lib/scoring";
import { FilterBar } from "../filter-bar";
import { DeleteSubmissionButton } from "./delete-submission-button";

export const metadata = { title: "Submissions" };

const PAGE_SIZE = 20;

export default async function SubmissionsPage({ searchParams }: PageProps<"/admin/submissions">) {
  const filters = parseFilters(await searchParams);
  const where = buildWhere(filters);

  const [rows, total, branches] = await Promise.all([
    prisma.submission.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        position: true,
        branchNameSnapshot: true,
        citySnapshot: true,
        vehicleType: true,
        vrcScore: true,
        vrcMax: true,
        vrcStatus: true,
        fitScore: true,
        fitMax: true,
        fitStatus: true,
        finalStatus: true,
        temperature: true,
        createdAt: true,
      },
    }),
    prisma.submission.count({ where }),
    prisma.branch.findMany({
      orderBy: [{ city: "asc" }, { name: "asc" }],
      select: { id: true, name: true, city: true },
    }),
  ]);

  const cities = [...new Set(branches.map((b) => b.city))].sort();
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const query = filtersToQuery(filters);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display-2">Submissions</h1>
          <p className="text-sm ink-muted">{total} data sesuai filter.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/admin/submissions/ekspor-excel?${query}`} className="btn-base btn-primary">
            Ekspor Excel
          </a>
          <a href={`/admin/submissions/ekspor?${query}`} className="btn-base btn-secondary">
            Ekspor CSV
          </a>
        </div>
      </div>

      <FilterBar cities={cities} branches={branches} withSearch basePath="/admin/submissions" />

      <section className="panel p-4">
        {rows.length === 0 ? (
          <p className="border border-dashed border-[color:var(--line)] px-4 py-10 text-center text-sm ink-muted">
            Tidak ada submission yang cocok dengan filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-[color:var(--line)] text-left label-caps">
                  <th className="py-2 pr-3">NPK</th>
                  <th className="py-2 pr-3">Jabatan</th>
                  <th className="py-2 pr-3">Cabang / Kota</th>
                  <th className="py-2 pr-3">Kendaraan</th>
                  <th className="py-2 pr-3">VRC</th>
                  <th className="py-2 pr-3">FIT</th>
                  <th className="py-2 pr-3">Suhu</th>
                  <th className="py-2 pr-3">Status akhir</th>
                  <th className="py-2 pr-3">Waktu</th>
                  <th className="py-2">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-[color:var(--line)] last:border-0 hover:bg-[color:var(--color-astra-50)]"
                  >
                    <td className="py-2.5 pr-3 font-semibold">
                      <Link href={`/admin/submissions/${row.id}`} className="underline">
                        {row.name}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3">{row.position}</td>
                    <td className="py-2.5 pr-3">
                      {row.branchNameSnapshot}
                      <span className="block text-xs ink-muted">{row.citySnapshot}</span>
                    </td>
                    <td className="py-2.5 pr-3">{row.vehicleType === "MOTOR" ? "Motor" : "Mobil"}</td>
                    <td className="py-2.5 pr-3">
                      <RagBadge status={row.vrcStatus} label={VRC_LABEL[row.vrcStatus]} solid />
                      <span className="mt-1 block font-mono text-xs">
                        {row.vrcScore}/{row.vrcMax}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">
                      <RagBadge status={row.fitStatus} label={FIT_LABEL[row.fitStatus]} solid />
                      <span className="mt-1 block font-mono text-xs">
                        {row.fitScore}/{row.fitMax}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs">
                      {Number(row.temperature).toFixed(1).replace(".", ",")} °C
                    </td>
                    <td className="py-2.5 pr-3">
                      <FinalBadge status={row.finalStatus} label={FINAL_LABEL[row.finalStatus]} />
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs">
                      {new Intl.DateTimeFormat("id-ID", {
                        dateStyle: "short",
                        timeStyle: "short",
                        timeZone: "Asia/Jakarta",
                      }).format(row.createdAt)}
                    </td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/submissions/${row.id}`}
                          className="btn-base btn-secondary px-3.5 py-2 text-[13px]"
                        >
                          Lihat jawaban
                        </Link>
                        <DeleteSubmissionButton id={row.id} name={row.name} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <nav className="mt-4 flex items-center justify-between gap-3" aria-label="Paginasi">
            <PageLink
              href={`/admin/submissions?${filtersToQuery(filters, { halaman: String(filters.page - 1) })}`}
              disabled={filters.page <= 1}
            >
              Sebelumnya
            </PageLink>
            <span className="label-caps">
              Halaman {filters.page} dari {totalPages}
            </span>
            <PageLink
              href={`/admin/submissions?${filtersToQuery(filters, { halaman: String(filters.page + 1) })}`}
              disabled={filters.page >= totalPages}
            >
              Berikutnya
            </PageLink>
          </nav>
        )}
      </section>
    </div>
  );
}

function PageLink({
  href,
  disabled,
  children,
}: {
  href: string;
  disabled: boolean;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <span className="btn-base btn-secondary opacity-40">
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      className="btn-base btn-secondary"
    >
      {children}
    </Link>
  );
}
