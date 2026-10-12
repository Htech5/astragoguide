import { ActionForm, SubmitButton } from "@/components/action-form";
import { prisma } from "@/lib/db";
import { createBranch, importBranches, toggleBranch, updateBranch } from "./actions";

export const metadata = { title: "Manajemen Cabang" };

const INPUT = "field text-[14px]";

export default async function BranchPage() {
  const branches = await prisma.branch.findMany({
    orderBy: [{ city: "asc" }, { name: "asc" }],
    include: { _count: { select: { submissions: true } } },
  });

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="display-2">Cabang</h1>
        <p className="text-sm ink-muted">
          Cabang yang sudah memiliki submission tidak dihapus, cukup dinonaktifkan.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="panel p-4">
          <h2 className="label-caps mb-3">Tambah cabang</h2>
          <ActionForm action={createBranch} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 label-caps">
              Nama cabang
              <input name="name" required maxLength={100} className={INPUT} />
            </label>
            <label className="flex flex-col gap-1.5 label-caps">
              Kota
              <input name="city" required maxLength={100} className={INPUT} />
            </label>
            <SubmitButton className="self-start">Tambah</SubmitButton>
          </ActionForm>
        </section>

        <section className="panel p-4">
          <h2 className="label-caps mb-1">Impor massal</h2>
          <p className="mb-3 text-xs ink-muted">
            Satu baris per cabang dengan format: Nama Cabang, Kota
          </p>
          <ActionForm action={importBranches} className="flex flex-col gap-3">
            <textarea
              name="daftar"
              rows={5}
              placeholder={"Cabang Darmo, Surabaya\nCabang Dago, Bandung"}
              className={`${INPUT} font-mono`}
            />
            <SubmitButton variant="secondary" className="self-start">
              Impor
            </SubmitButton>
          </ActionForm>
        </section>
      </div>

      <section className="panel p-4">
        <h2 className="label-caps mb-3">Daftar cabang ({branches.length})</h2>
        {branches.length === 0 ? (
          <p className="border border-dashed border-[color:var(--line)] px-4 py-10 text-center text-sm ink-muted">
            Belum ada cabang. Tambahkan lewat form di atas.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {branches.map((branch) => (
              <li
                key={branch.id}
                className="border border-[color:var(--line)] p-3"
              >
                <ActionForm
                  action={updateBranch}
                  className="flex flex-col gap-3 sm:flex-row sm:items-end"
                >
                  <input type="hidden" name="id" value={branch.id} />
                  <label className="flex flex-1 flex-col gap-1.5 label-caps">
                    Nama cabang
                    <input
                      name="name"
                      defaultValue={branch.name}
                      maxLength={100}
                      className={INPUT}
                    />
                  </label>
                  <label className="flex flex-1 flex-col gap-1.5 label-caps">
                    Kota
                    <input
                      name="city"
                      defaultValue={branch.city}
                      maxLength={100}
                      className={INPUT}
                    />
                  </label>
                  <SubmitButton variant="secondary">Simpan</SubmitButton>
                </ActionForm>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-xs ink-muted">
                    <span
                      className={`px-2 py-0.5 font-mono text-[10px] tracking-wider uppercase ${
                        branch.isActive
                          ? "bg-[color:var(--color-ok-bg)] text-[color:var(--color-ok)]"
                          : "bg-[color:var(--surface-sunken)] ink-muted"
                      }`}
                    >
                      {branch.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                    {branch._count.submissions} submission
                  </span>
                  <ActionForm action={toggleBranch}>
                    <input type="hidden" name="id" value={branch.id} />
                    <SubmitButton variant={branch.isActive ? "danger" : "secondary"}>
                      {branch.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </SubmitButton>
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
