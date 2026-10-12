import type { Rag } from "./scoring";

export interface FollowUp {
  karyawan: string;
  atasan: string;
}

export const VRC_FOLLOW_UP: Record<Rag, FollowUp> = {
  HIJAU: {
    karyawan: "Kirim hasil melalui form digital dan lanjutkan mobilisasi sesuai rencana.",
    atasan: "Melakukan verifikasi acak dan mengapresiasi kepatuhan.",
  },
  KUNING: {
    karyawan:
      "Perbaiki komponen bernilai 1 bila memungkinkan (isi angin, isi bahan bakar, setel spion, lumasi rantai), lalu lakukan pemeriksaan ulang. Bila tidak dapat diperbaiki sendiri, laporkan sebelum mobilisasi.",
    atasan:
      "Memberikan keputusan dalam waktu maksimal 30 menit: menyetujui keberangkatan setelah perbaikan, menjadwalkan ulang kunjungan, atau mengatur kendaraan pengganti.",
  },
  MERAH: {
    karyawan:
      "Direkomendasikan tidak melakukan mobilisasi. Laporkan segera kepada atasan disertai foto komponen bermasalah melalui form digital.",
    atasan:
      "Merekomendasikan penundaan penugasan mobilisasi, mengatur perbaikan atau kendaraan pengganti, serta mencatat kejadian sebagai temuan kondisi tidak aman.",
  },
};

export const FIT_FOLLOW_UP: Record<Rag, FollowUp> = {
  HIJAU: {
    karyawan: "Kirim hasil melalui form digital dan lanjutkan mobilisasi.",
    atasan: "Memantau rekap harian dan memberikan apresiasi atas kepatuhan pelaporan.",
  },
  KUNING: {
    karyawan:
      "Lakukan pemulihan singkat 20–30 menit (istirahat, minum, makan, atau tidur singkat), kemudian nilai ulang. Sampaikan kondisi kepada atasan sebelum mobilisasi. Bila status tetap kuning, mobilisasi hanya untuk rute dekat dengan pendampingan atau penyesuaian jadwal oleh atasan.",
    atasan:
      "Menyesuaikan beban kunjungan hari itu, memprioritaskan rute dekat, dan melakukan pengecekan ulang pada siang hari.",
  },
  MERAH: {
    karyawan:
      "Direkomendasikan tidak melakukan mobilisasi dan segera melaporkan kondisi kepada atasan. Bila terdapat gejala kesehatan, periksakan diri.",
    atasan:
      "Mengalihkan atau menjadwalkan ulang kunjungan, mengarahkan karyawan beristirahat atau memeriksakan diri, serta mencatat kejadian pada rekap cabang tanpa memberikan sanksi.",
  },
};

export const NO_BLAME_TEXT =
  "Status kuning dan merah adalah informasi, bukan kesalahan. Tujuan FIT-CHECK dan VRC adalah mencegah kecelakaan, bukan mencari siapa yang lalai. Yang dinilai sebagai pelanggaran adalah tidak melakukan pemeriksaan, mengisi hasil secara tidak jujur, atau melakukan mobilisasi pada status merah tanpa persetujuan atasan.";
