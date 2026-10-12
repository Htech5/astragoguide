import { BRAND } from "@/lib/brand";
import { FIT_FOLLOW_UP, NO_BLAME_TEXT, VRC_FOLLOW_UP } from "@/lib/follow-up";
import {
  FINAL_LABEL,
  FINAL_MEANING,
  FIT_LABEL,
  temperatureNote,
  VRC_LABEL,
  type FinalStatus,
  type Rag,
} from "@/lib/scoring";
import type { AppSettings } from "@/lib/settings";

interface AnswerRow {
  id: string;
  section: string;
  questionTextSnapshot: string;
  optionLabelSnapshot: string;
  score: number;
  isCriticalSnapshot: boolean;
}

interface Props {
  submission: {
    id: string;
    name: string;
    position: string;
    branchNameSnapshot: string;
    citySnapshot: string;
    vehicleType: "MOTOR" | "MOBIL";
    vrcScore: number;
    vrcMax: number;
    vrcPercent: number;
    vrcStatus: Rag;
    vrcReason: string | null;
    fitScore: number;
    fitMax: number;
    fitStatus: Rag;
    fitReason: string | null;
    finalStatus: FinalStatus;
    temperature: number;
    temperatureScore: number;
    createdAt: Date;
  };
  answers: AnswerRow[];
  settings: AppSettings;
}

const DATE_LONG = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

function num(value: number, digits = 1) {
  return value.toFixed(digits).replace(".", ",");
}

function countBy(rows: AnswerRow[], score: number) {
  return rows.filter((r) => r.score === score).length;
}

function ItemTable({ rows, caption }: { rows: AnswerRow[]; caption: string }) {
  return (
    <table className="pd-table pd-table-item">
      <caption className="pd-caption">{caption}</caption>
      <thead>
        <tr>
          <th className="pd-num">No.</th>
          <th>Item pemeriksaan</th>
          <th>Hasil yang dipilih</th>
          <th className="pd-num">Skor</th>
          <th className="pd-num">Kritikal</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={row.id}>
            <td className="pd-num">{i + 1}</td>
            <td>{row.questionTextSnapshot}</td>
            <td>{row.optionLabelSnapshot}</td>
            <td className="pd-num">{row.score}</td>
            <td className="pd-num">{row.isCriticalSnapshot ? "Ya" : "–"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Versi dokumen dari halaman hasil. Hanya tampil saat dicetak: tipografi serif,
 * bagian bernomor, tabel bergaris horizontal, dan narasi yang menjelaskan angkanya.
 */
export function PrintReport({ submission, answers, settings }: Props) {
  const vrcSection = submission.vehicleType === "MOTOR" ? "VRC_MOTOR" : "VRC_MOBIL";
  const vrcRows = answers.filter((a) => a.section === vrcSection);
  const fitARows = answers.filter((a) => a.section === "FIT_A");
  const fitCRows = answers.filter((a) => a.section === "FIT_C");
  const issues = [...answers]
    .filter((a) => a.score < 2)
    .sort((a, b) => a.score - b.score || Number(b.isCriticalSnapshot) - Number(a.isCriticalSnapshot));

  const vehicleWord = submission.vehicleType === "MOTOR" ? "sepeda motor" : "mobil";
  const vrcFollowUp = VRC_FOLLOW_UP[submission.vrcStatus];
  const fitFollowUp = FIT_FOLLOW_UP[submission.fitStatus];
  const tempNote = temperatureNote(submission.temperature, settings.temp);

  return (
    <article className="pd-doc" aria-hidden="true">
      <header className="pd-head">
        <p className="pd-org">
          {BRAND.organization} · {BRAND.appName} {BRAND.appTagline}
        </p>
        <h1 className="pd-title">
          Laporan Vehicle Readiness Check dan Pemeriksaan Kesiapan Diri
        </h1>
        <p className="pd-subtitle">
          Dokumen hasil pemeriksaan harian sebelum mobilisasi karyawan lapangan
        </p>
        <p className="pd-meta">
          Nomor dokumen {submission.id} · Pemeriksaan {DATE_LONG.format(submission.createdAt)}
        </p>
      </header>

      <section className="pd-abstract">
        <p className="pd-abstract-title">Ringkasan</p>
        <p>
          Pemeriksaan atas nama <strong>{submission.name}</strong> ({submission.position}) dari{" "}
          {submission.branchNameSnapshot}, {submission.citySnapshot}, memakai kendaraan{" "}
          {vehicleWord}, menghasilkan keputusan{" "}
          <strong>{FINAL_LABEL[submission.finalStatus]}</strong>.{" "}
          {FINAL_MEANING[submission.finalStatus]} Kesiapan kendaraan dinilai{" "}
          {submission.vrcScore} dari {submission.vrcMax} poin ({num(submission.vrcPercent)} persen,
          status {VRC_LABEL[submission.vrcStatus]}), sedangkan kesiapan diri dinilai{" "}
          {submission.fitScore} dari {submission.fitMax} poin (status{" "}
          {FIT_LABEL[submission.fitStatus]}). Suhu tubuh terukur {num(submission.temperature)} derajat
          Celsius dengan keterangan {tempNote.toLowerCase()}.{" "}
          {issues.length === 0
            ? "Tidak ada item yang memerlukan tindak lanjut."
            : `Terdapat ${issues.length} item yang memerlukan tindak lanjut, dirinci pada Bagian 5.`}
        </p>
      </section>

      <section className="pd-section">
        <h2>Identitas pemeriksaan</h2>
        <table className="pd-table pd-table-kv">
          <tbody>
            <tr>
              <th>Nama karyawan</th>
              <td>{submission.name}</td>
            </tr>
            <tr>
              <th>Posisi atau jabatan</th>
              <td>{submission.position}</td>
            </tr>
            <tr>
              <th>Cabang</th>
              <td>
                {submission.branchNameSnapshot}, {submission.citySnapshot}
              </td>
            </tr>
            <tr>
              <th>Jenis kendaraan</th>
              <td>{submission.vehicleType === "MOTOR" ? "Sepeda Motor" : "Mobil"}</td>
            </tr>
            <tr>
              <th>Waktu pengisian</th>
              <td>{DATE_LONG.format(submission.createdAt)} WIB</td>
            </tr>
            <tr>
              <th>Keputusan akhir</th>
              <td>{FINAL_LABEL[submission.finalStatus]}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="pd-section">
        <h2>Metode penilaian</h2>
        <p>
          Setiap item dinilai memakai skala tiga tingkat: skor 2 untuk kondisi baik, skor 1 untuk
          kondisi yang masih dapat ditoleransi namun perlu perhatian, dan skor 0 untuk kondisi tidak
          layak. Penilaian dihitung ulang di sisi server berdasarkan definisi pertanyaan yang berlaku
          saat pengisian, sehingga perubahan pertanyaan di kemudian hari tidak mengubah dokumen ini.
        </p>
        <p>
          Status kesiapan kendaraan ditetapkan dari persentase perolehan skor: hijau bila mencapai
          sekurang-kurangnya {num(settings.vrc.greenPercent)} persen, kuning bila mencapai{" "}
          {num(settings.vrc.yellowPercent)} persen, dan merah bila di bawahnya. Status kesiapan diri
          memakai skor absolut: hijau bila mencapai {settings.fit.greenScore} poin, kuning bila
          mencapai {settings.fit.yellowScore} poin, dan merah bila di bawahnya.
        </p>
        <p>
          Aturan item kritikal mendahului perhitungan skor. Satu item kritikal bernilai 0 menetapkan
          status merah berapa pun total skornya, sedangkan item kritikal bernilai 1 menurunkan status
          hijau menjadi kuning. Skor suhu tubuh mengikuti rentang berikut: {num(settings.temp.normalMin)}{" "}
          sampai {num(settings.temp.normalMax)} derajat Celsius bernilai 2;{" "}
          {num(settings.temp.normalMax + 0.1)} sampai {num(settings.temp.feverMin - 0.1)} derajat
          Celsius atau {num(settings.temp.warnLowMin)} sampai {num(settings.temp.normalMin - 0.1)}{" "}
          derajat Celsius bernilai 1; serta {num(settings.temp.feverMin)} derajat Celsius ke atas atau
          di bawah {num(settings.temp.warnLowMin)} derajat Celsius bernilai 0. Keputusan akhir diambil
          dari status terburuk antara kedua penilaian.
        </p>
      </section>

      <section className="pd-section">
        <h2>Hasil pemeriksaan kendaraan</h2>
        <p>
          Pemeriksaan mencakup {vrcRows.length} item pada {vehicleWord} dengan skor maksimum{" "}
          {submission.vrcMax} poin. Perolehan sebesar {submission.vrcScore} poin setara{" "}
          {num(submission.vrcPercent)} persen dan menempatkan kendaraan pada status{" "}
          {VRC_LABEL[submission.vrcStatus]}. Sebanyak {countBy(vrcRows, 2)} item dinilai baik,{" "}
          {countBy(vrcRows, 1)} item perlu perhatian, dan {countBy(vrcRows, 0)} item dinilai tidak
          layak.
          {submission.vrcReason ? ` ${submission.vrcReason}.` : ""}
        </p>
        <ItemTable rows={vrcRows} caption="Tabel 1. Rincian penilaian kesiapan kendaraan" />
      </section>

      <section className="pd-section">
        <h2>Hasil pemeriksaan kesiapan diri</h2>
        <p>
          Kesiapan diri dinilai dari {fitARows.length} pertanyaan kondisi fisik dan kelelahan,
          pengukuran suhu tubuh, serta {fitCRows.length} pengujian keseimbangan, dengan skor maksimum{" "}
          {submission.fitMax} poin. Perolehan sebesar {submission.fitScore} poin menempatkan karyawan
          pada status {FIT_LABEL[submission.fitStatus]}. Suhu tubuh terukur{" "}
          {num(submission.temperature)} derajat Celsius sehingga memperoleh skor{" "}
          {submission.temperatureScore} dengan keterangan {tempNote.toLowerCase()}.
          {submission.fitReason ? ` ${submission.fitReason}.` : ""}
        </p>
        <ItemTable rows={fitARows} caption="Tabel 2. Kuesioner kesiapan fisik dan kelelahan" />
        <ItemTable rows={fitCRows} caption="Tabel 3. Pengujian keseimbangan" />
      </section>

      <section className="pd-section">
        <h2>Temuan yang perlu ditindaklanjuti</h2>
        {issues.length === 0 ? (
          <p>
            Tidak ditemukan item bernilai 0 maupun 1. Seluruh aspek pemeriksaan berada pada kondisi
            baik sehingga tidak ada perbaikan yang perlu dijadwalkan dari pemeriksaan ini.
          </p>
        ) : (
          <>
            <p>
              Item berikut memperoleh skor di bawah 2 dan menjadi dasar tindak lanjut pada Bagian 6.
              Urutan disusun dari kondisi terburuk.
            </p>
            <ol className="pd-list">
              {issues.map((item) => (
                <li key={item.id}>
                  <strong>{item.questionTextSnapshot}</strong>
                  {item.isCriticalSnapshot ? " (item kritikal)" : ""} — skor {item.score},{" "}
                  {item.optionLabelSnapshot.toLowerCase()}.
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      <section className="pd-section">
        <h2>Rekomendasi tindak lanjut</h2>
        <p className="pd-lead">
          Kesiapan kendaraan, status {VRC_LABEL[submission.vrcStatus]}
        </p>
        <dl className="pd-dl">
          <dt>Karyawan</dt>
          <dd>{vrcFollowUp.karyawan}</dd>
          <dt>Atasan atau PIC Safety</dt>
          <dd>{vrcFollowUp.atasan}</dd>
        </dl>
        <p className="pd-lead">Kesiapan diri, status {FIT_LABEL[submission.fitStatus]}</p>
        <dl className="pd-dl">
          <dt>Karyawan</dt>
          <dd>{fitFollowUp.karyawan}</dd>
          <dt>Atasan atau PIC Safety</dt>
          <dd>{fitFollowUp.atasan}</dd>
        </dl>
      </section>

      <section className="pd-section">
        <h2>Catatan prinsip no-blame</h2>
        <p>{NO_BLAME_TEXT}</p>
      </section>

      <section className="pd-sign">
        <div>
          <p>Karyawan yang diperiksa</p>
          <div className="pd-sign-line" />
          <p className="pd-sign-name">{submission.name}</p>
        </div>
        <div>
          <p>Atasan atau PIC Safety</p>
          <div className="pd-sign-line" />
          <p className="pd-sign-name">Nama terang dan tanggal</p>
        </div>
      </section>

      <footer className="pd-foot">
        Dokumen ini dihasilkan otomatis oleh {BRAND.appName} {BRAND.appTagline} pada{" "}
        {DATE_LONG.format(new Date())} WIB. Perhitungan skor dilakukan di server dan tidak dapat
        diubah dari sisi pengisi.
      </footer>
    </article>
  );
}
