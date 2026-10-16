import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/password";
import { normalizeSslMode } from "../src/lib/pg-url";
import type { QuestionSection } from "../src/generated/prisma/enums";

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("DIRECT_URL atau DATABASE_URL wajib diatur di .env");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: normalizeSslMode(connectionString) }),
});

type SeedQuestion = {
  text: string;
  howToCheck?: string;
  label2: string;
  label1: string;
  label0: string;
  isCritical?: boolean;
};

const VRC_MOTOR: SeedQuestion[] = [
  {
    text: "Ban depan & belakang",
    howToCheck:
      "Inspeksi visual tapak, dinding ban, benda asing, retak/benjol; cek tekanan menggunakan tire pressure gauge sesuai rekomendasi pabrikan",
    label2: "Kembangan tebal, tekanan sesuai standar, tidak ada retak",
    label1: "Kembangan mulai tipis atau tekanan kurang, masih dapat diisi sebelum berangkat",
    label0: "Botak, retak, benjol, atau bocor",
    isCritical: true,
  },
  {
    text: "Rem depan & belakang",
    howToCheck:
      "Operasikan tuas/pedal rem; cek free play, respons pengereman, bunyi abnormal, dan kebocoran minyak rem",
    label2: "Rem pakem, tuas tidak blong, minyak rem cukup",
    label1: "Rem kurang pakem atau tuas agak dalam",
    label0: "Rem blong, berbunyi keras, atau minyak rem bocor",
    isCritical: true,
  },
  {
    text: "Lampu (utama, sein, rem, klakson)",
    howToCheck:
      "Nyalakan lampu utama, sein, dan lampu rem, lalu bunyikan klakson; pastikan semuanya berfungsi.",
    label2: "Semua berfungsi normal",
    label1: "Satu lampu redup tetapi masih menyala",
    label0: "Lampu utama, rem, atau sein mati",
    isCritical: true,
  },
  {
    text: "Spion kiri & kanan",
    howToCheck: "Atur posisi berkendara kemudian pastikan area belakang dan samping dapat terlihat",
    label2: "Dua spion terpasang dan pandangan jelas",
    label1: "Spion longgar atau perlu disetel ulang",
    label0: "Spion pecah atau hanya satu terpasang",
  },
  {
    text: "Oli mesin",
    howToCheck:
      "Periksa melalui dipstick/sight glass sesuai prosedur manual kendaraan; cek adanya rembesan",
    label2: "Volume dan warna oli normal, belum melewati jadwal ganti",
    label1: "Mendekati jadwal ganti oli",
    label0: "Oli sangat kurang, hitam pekat, atau terdapat rembesan",
  },
  {
    text: "Rantai atau CVT dan gir",
    howToCheck:
      "Motor manual: cek slack, kondisi dan pelumasan rantai. Motor matik: dengarkan suara/getaran abnormal dari CVT saat operasi",
    label2: "Ketegangan pas, terlumasi, tidak ada suara kasar",
    label1: "Rantai agak kendur atau kering",
    label0: "Rantai sangat kendur, aus, atau terdengar suara kasar",
  },
  {
    text: "Standar, kunci kontak & kelistrikan",
    howToCheck:
      "Cek standar samping/tengah, starter, dan fungsi engine stop switch bila tersedia",
    label2: "Semua berfungsi normal",
    label1: "Standar keras atau starter lemah",
    label0: "Standar patah atau kelistrikan bermasalah",
  },
  {
    text: "Bahan bakar",
    howToCheck: "Periksa indikator level bahan bakar dan bandingkan dengan rencana jarak tempuh",
    label2: "Cukup untuk seluruh rute atau lebih",
    label1: "Cukup hanya untuk sebagian rute, perlu isi di jalan",
    label0: "Berada pada garis merah",
  },
  {
    text: "Kelengkapan dokumen",
    howToCheck: "Verifikasi SIM dan STNK, identitas kendaraan, serta masa berlaku",
    label2: "SIM dan STNK lengkap dan berlaku",
    label1: "Masa berlaku kurang dari 30 hari",
    label0: "Tidak dibawa atau sudah kedaluwarsa",
    isCritical: true,
  },
  {
    text: "APD (helm SNI, jaket, sarung tangan, sepatu)",
    howToCheck:
      "Periksa helm berstandar SNI, jaket, sarung tangan, celana panjang, dan sepatu serta kondisi fisiknya",
    label2: "Lengkap dan kondisi baik",
    label1: "Lengkap tetapi ada komponen yang mulai aus",
    label0: "Tidak lengkap atau helm retak/tidak SNI",
    isCritical: true,
  },
];

const VRC_MOBIL: SeedQuestion[] = [
  {
    text: "Ban (4 roda) dan ban serep",
    howToCheck: "Cek kembangan, dinding ban, dan tekanan angin termasuk ban serep",
    label2: "Seluruh ban baik, tekanan sesuai, ban serep siap",
    label1: "Tekanan kurang pada salah satu ban atau ban serep kempes",
    label0: "Ban botak, retak, benjol, atau bocor",
    isCritical: true,
  },
  {
    text: "Rem kaki & rem parkir",
    howToCheck: "Injak pedal rem dan tarik rem tangan; cek ketinggian minyak rem",
    label2: "Pedal keras, rem parkir menahan, minyak rem cukup",
    label1: "Pedal agak dalam atau minyak rem mendekati batas bawah",
    label0: "Rem blong, tidak menahan, atau minyak rem di bawah batas",
    isCritical: true,
  },
  {
    text: "Lampu (utama, sein, rem, mundur, hazard)",
    howToCheck: "Nyalakan seluruh lampu dan minta bantuan rekan untuk memeriksa lampu rem",
    label2: "Semua berfungsi normal",
    label1: "Satu lampu redup tetapi masih menyala",
    label0: "Lampu utama, rem, atau sein mati",
    isCritical: true,
  },
  {
    text: "Sabuk pengaman",
    howToCheck: "Tarik dan kunci sabuk pada seluruh kursi yang digunakan",
    label2: "Semua berfungsi dan mengunci dengan baik",
    label1: "Sabuk penumpang belakang seret",
    label0: "Sabuk pengemudi rusak atau tidak mengunci",
    isCritical: true,
  },
  {
    text: "Oli mesin",
    howToCheck: "Cek stik oli pada mesin dingin dan permukaan datar",
    label2: "Volume antara batas minimum dan maksimum",
    label1: "Mendekati batas minimum atau jadwal ganti",
    label0: "Di bawah batas minimum atau terdapat kebocoran",
  },
  {
    text: "Air radiator & sistem pendingin",
    howToCheck: "Cek tabung reservoir dan periksa kebocoran di bawah kendaraan",
    label2: "Volume cukup, tidak ada kebocoran",
    label1: "Sedikit di bawah batas normal",
    label0: "Kosong, terdapat kebocoran, atau indikator suhu menyala",
  },
  {
    text: "Aki & kelistrikan",
    howToCheck: "Nyalakan mesin dan perhatikan respons starter serta lampu indikator",
    label2: "Starter responsif, tidak ada indikator menyala",
    label1: "Starter agak lemah",
    label0: "Mesin sulit hidup atau indikator aki menyala",
  },
  {
    text: "Wiper & air wiper",
    howToCheck: "Uji kedua kecepatan wiper dan semprotan air",
    label2: "Karet lentur, sapuan bersih, air tersedia",
    label1: "Sapuan meninggalkan garis atau air hampir habis",
    label0: "Wiper tidak berfungsi atau karet sobek",
  },
  {
    text: "Kaca & spion",
    howToCheck: "Periksa kebersihan kaca depan, kaca samping, dan ketiga spion",
    label2: "Bersih, tidak retak, pandangan jelas",
    label1: "Kotor atau spion perlu disetel",
    label0: "Kaca retak menghalangi pandangan atau spion rusak",
  },
  {
    text: "Bahan bakar",
    howToCheck: "Lihat indikator terhadap rencana rute",
    label2: "Cukup untuk seluruh rute atau lebih",
    label1: "Cukup untuk sebagian rute",
    label0: "Berada pada garis merah",
  },
  {
    text: "Kelengkapan dokumen",
    howToCheck: "Periksa SIM, STNK, dan masa berlaku pajak",
    label2: "Lengkap dan berlaku",
    label1: "Masa berlaku kurang dari 30 hari",
    label0: "Tidak dibawa atau kadaluwarsa",
    isCritical: true,
  },
  {
    text: "Perlengkapan darurat",
    howToCheck: "Cek dongkrak, kunci roda, segitiga pengaman, APAR, P3K, dan senter",
    label2: "Lengkap dan berfungsi",
    label1: "Ada komponen yang kurang tetapi tidak kritikal",
    label0: "Dongkrak, kunci roda, atau segitiga pengaman tidak ada",
  },
];

const FIT_A: SeedQuestion[] = [
  {
    text: "Berapa lama Anda tidur tadi malam?",
    label2: "6 jam atau lebih",
    label1: "4 hingga kurang dari 6 jam",
    label0: "Kurang dari 4 jam",
    isCritical: true,
  },
  {
    text: "Bagaimana kualitas tidur Anda?",
    label2: "Nyenyak, bangun terasa segar",
    label1: "Terbangun beberapa kali",
    label0: "Hampir tidak tidur atau tidur sangat gelisah",
  },
  {
    text: "Berapa total jam kerja Anda kemarin?",
    label2: "9 jam atau kurang",
    label1: "Lebih dari 9 hingga 11 jam",
    label0: "Lebih dari 11 jam",
  },
  {
    text: "Bagaimana kondisi fisik Anda saat ini?",
    label2: "Segar, tidak ada keluhan",
    label1: "Sedikit lelah, pegal, atau mengantuk ringan",
    label0: "Pusing, sakit kepala, demam, nyeri, mual, atau gangguan penglihatan",
    isCritical: true,
  },
  {
    text: "Apakah Anda mengonsumsi obat atau alkohol dalam 8 jam terakhir?",
    label2: "Tidak mengonsumsi apa pun",
    label1: "Obat tanpa efek kantuk (misalnya vitamin atau obat maag)",
    label0: "Obat flu, antihistamin, obat penenang, atau alkohol",
    isCritical: true,
  },
  {
    text: "Bagaimana kondisi emosi dan konsentrasi Anda?",
    label2: "Tenang dan fokus",
    label1: "Ada pikiran yang cukup mengganggu",
    label0: "Sangat cemas, marah, tertekan, atau sulit berkonsentrasi",
  },
  {
    text: "Apakah Anda sudah makan dan minum pagi ini?",
    label2: "Sudah makan dan minum cukup",
    label1: "Hanya minum",
    label0: "Belum makan dan belum minum",
  },
];

const FIT_C: SeedQuestion[] = [
  {
    text: "Hasil uji berjalan lurus",
    howToCheck:
      "Lintasan lurus 5-10 meter di area datar dan tidak licin, berjalan tumit-ke-ujung-jari kaki, didampingi PIC Safety",
    label2: "Mampu mengikuti garis hingga selesai tanpa kehilangan keseimbangan",
    label1:
      "Terdapat 1-2 langkah keluar garis atau koreksi keseimbangan (istirahat beberapa menit dan ulangi pengujian)",
    label0:
      "Tidak mampu menyelesaikan lintasan, kehilangan keseimbangan berulang, atau membutuhkan bantuan",
  },
];

const SETTINGS: Array<{ key: string; value: unknown }> = [
  { key: "guideVideoUrl", value: "" },
  { key: "guidePdfUrl", value: "" },
  { key: "guidePdfName", value: "" },
  { key: "vrcThresholds", value: { greenPercent: 85, yellowPercent: 70 } },
  { key: "fitThresholds", value: { greenScore: 15, yellowScore: 11 } },
  {
    key: "tempThresholds",
    value: { normalMin: 36.1, normalMax: 37.2, warnLowMin: 35.5, feverMin: 37.5 },
  },
];

function requirePassword(name: string, value: string | undefined): string {
  if (!value || value.length < 8) {
    throw new Error(`${name} wajib diisi dan minimal 8 karakter. Seed dibatalkan.`);
  }
  return value;
}

function requireValue(name: string, value: string | undefined): string {
  if (!value) throw new Error(`${name} wajib diisi di .env. Seed dibatalkan.`);
  return value;
}

async function seedSection(section: QuestionSection, list: SeedQuestion[]) {
  for (const [index, q] of list.entries()) {
    const existing = await prisma.question.findFirst({
      where: { section, text: q.text },
    });
    const data = {
      section,
      text: q.text,
      howToCheck: q.howToCheck ?? null,
      label2: q.label2,
      label1: q.label1,
      label0: q.label0,
      isCritical: q.isCritical ?? false,
      sortOrder: index + 1,
    };
    if (existing) {
      await prisma.question.update({ where: { id: existing.id }, data });
    } else {
      await prisma.question.create({ data });
    }
  }
}

async function main() {
  const adminUsername = requireValue("ADMIN_USERNAME", process.env.ADMIN_USERNAME);
  const adminPassword = requirePassword("ADMIN_PASSWORD", process.env.ADMIN_PASSWORD);
  const employeeUsername = requireValue("EMPLOYEE_USERNAME", process.env.EMPLOYEE_USERNAME);
  const employeePassword = requirePassword("EMPLOYEE_PASSWORD", process.env.EMPLOYEE_PASSWORD);

  await prisma.user.upsert({
    where: { username: adminUsername },
    update: { passwordHash: await hashPassword(adminPassword), role: "ADMIN" },
    create: {
      username: adminUsername,
      passwordHash: await hashPassword(adminPassword),
      role: "ADMIN",
    },
  });

  await prisma.user.upsert({
    where: { username: employeeUsername },
    update: { passwordHash: await hashPassword(employeePassword), role: "EMPLOYEE" },
    create: {
      username: employeeUsername,
      passwordHash: await hashPassword(employeePassword),
      role: "EMPLOYEE",
    },
  });

  await seedSection("VRC_MOTOR", VRC_MOTOR);
  await seedSection("VRC_MOBIL", VRC_MOBIL);
  await seedSection("FIT_A", FIT_A);
  await seedSection("FIT_C", FIT_C);

  const branches = [
    { name: "Cabang Contoh 1", city: "Surabaya" },
    { name: "Cabang Contoh 2", city: "Bandung" },
    { name: "Cabang Contoh 3", city: "Makassar" },
  ];
  for (const b of branches) {
    await prisma.branch.upsert({
      where: { name_city: { name: b.name, city: b.city } },
      update: {},
      create: b,
    });
  }

  for (const s of SETTINGS) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: {},
      create: { key: s.key, value: s.value as never },
    });
  }

  console.log("Seed selesai: akun, pertanyaan, cabang contoh, dan pengaturan awal siap.");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
