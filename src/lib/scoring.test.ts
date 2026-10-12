import { describe, expect, it } from "vitest";
import {
  computeFit,
  computeVrc,
  finalStatus,
  parseTemperature,
  temperatureNote,
  temperatureScore,
  type Rag,
  type Score,
  type ScoredItem,
} from "./scoring";

function items(scores: Score[], criticalIndexes: number[] = []): ScoredItem[] {
  return scores.map((score, i) => ({
    label: `Item ${i + 1}`,
    score,
    isCritical: criticalIndexes.includes(i),
  }));
}

function fill(count: number, score: Score): Score[] {
  return Array.from({ length: count }, () => score);
}

describe("computeVrc motor (10 item, maks 20)", () => {
  it("semua skor 2 = HIJAU", () => {
    const r = computeVrc(items(fill(10, 2), [0, 1]));
    expect(r.score).toBe(20);
    expect(r.max).toBe(20);
    expect(r.percent).toBe(100);
    expect(r.status).toBe<Rag>("HIJAU");
  });

  it("satu kritikal bernilai 0 = MERAH walau total tinggi", () => {
    const scores = fill(10, 2);
    scores[1] = 0;
    const r = computeVrc(items(scores, [1]));
    expect(r.score).toBe(18);
    expect(r.baseStatus).toBe<Rag>("HIJAU");
    expect(r.status).toBe<Rag>("MERAH");
    expect(r.reason).toContain("kritikal");
  });

  it("satu kritikal bernilai 1 = maksimal KUNING", () => {
    const scores = fill(10, 2);
    scores[0] = 1;
    const r = computeVrc(items(scores, [0]));
    expect(r.score).toBe(19);
    expect(r.baseStatus).toBe<Rag>("HIJAU");
    expect(r.status).toBe<Rag>("KUNING");
  });

  it("batas persentase 17 HIJAU / 16 KUNING", () => {
    const a = fill(10, 2);
    a[0] = 1;
    a[1] = 1;
    a[2] = 1;
    expect(computeVrc(items(a)).score).toBe(17);
    expect(computeVrc(items(a)).status).toBe<Rag>("HIJAU");

    const b = fill(10, 2);
    b[0] = 0;
    b[1] = 1;
    b[2] = 1;
    expect(computeVrc(items(b)).score).toBe(16);
    expect(computeVrc(items(b)).status).toBe<Rag>("KUNING");
  });

  it("batas persentase 14 KUNING / 13 MERAH", () => {
    const a = fill(10, 1);
    a[0] = 2;
    a[1] = 2;
    a[2] = 2;
    a[3] = 2;
    expect(computeVrc(items(a)).score).toBe(14);
    expect(computeVrc(items(a)).status).toBe<Rag>("KUNING");

    const b = fill(10, 1);
    b[0] = 2;
    b[1] = 2;
    b[2] = 2;
    expect(computeVrc(items(b)).score).toBe(13);
    expect(computeVrc(items(b)).status).toBe<Rag>("MERAH");
  });
});

describe("computeVrc mobil (12 item, maks 24)", () => {
  it("batas 21 HIJAU / 20 KUNING", () => {
    const a = fill(12, 2);
    a[0] = 1;
    a[1] = 1;
    a[2] = 1;
    expect(computeVrc(items(a)).score).toBe(21);
    expect(computeVrc(items(a)).status).toBe<Rag>("HIJAU");

    const b = fill(12, 2);
    b[0] = 0;
    b[1] = 1;
    b[2] = 1;
    expect(computeVrc(items(b)).score).toBe(20);
    expect(computeVrc(items(b)).status).toBe<Rag>("KUNING");
  });

  it("batas 17 KUNING / 16 MERAH", () => {
    const a = fill(12, 1);
    a[0] = 2;
    a[1] = 2;
    a[2] = 2;
    a[3] = 2;
    a[4] = 2;
    expect(computeVrc(items(a)).score).toBe(17);
    expect(computeVrc(items(a)).status).toBe<Rag>("KUNING");

    const b = fill(12, 1);
    b[0] = 2;
    b[1] = 2;
    b[2] = 2;
    b[3] = 2;
    expect(computeVrc(items(b)).score).toBe(16);
    expect(computeVrc(items(b)).status).toBe<Rag>("MERAH");
  });
});

describe("computeFit (maks 16)", () => {
  // Bagian A 7 item (kritikal index 0, 3, 4) + suhu (kritikal) + keseimbangan
  function fitItems(a: Score[], temp: Score, balance: Score): ScoredItem[] {
    const list = a.map((score, i) => ({
      label: `FIT A${i + 1}`,
      score,
      isCritical: [0, 3, 4].includes(i),
    }));
    list.push({ label: "Suhu tubuh", score: temp, isCritical: true });
    list.push({ label: "Uji keseimbangan", score: balance, isCritical: false });
    return list;
  }

  it("semua 2 = HIJAU, skor 18 dari maks 18", () => {
    const r = computeFit(fitItems(fill(7, 2), 2, 2));
    expect(r.score).toBe(18);
    expect(r.max).toBe(18);
    expect(r.status).toBe<Rag>("HIJAU");
  });

  it("total 15 tetapi tidur kurang dari 4 jam (kritikal 0) = MERAH", () => {
    const a = fill(7, 2);
    a[0] = 0;
    const r = computeFit(fitItems(a, 2, 1));
    expect(r.score).toBe(15);
    expect(r.baseStatus).toBe<Rag>("HIJAU");
    expect(r.status).toBe<Rag>("MERAH");
  });

  it("batas absolut 15 HIJAU / 14 KUNING", () => {
    const a15 = fill(7, 2);
    a15[1] = 0; // non-kritikal
    const r15 = computeFit(fitItems(a15, 2, 1));
    expect(r15.score).toBe(15);
    expect(r15.status).toBe<Rag>("HIJAU");

    const a14 = fill(7, 2);
    a14[1] = 0;
    a14[2] = 1;
    const r14 = computeFit(fitItems(a14, 2, 1));
    expect(r14.score).toBe(14);
    expect(r14.status).toBe<Rag>("KUNING");
  });

  it("batas absolut 11 KUNING / 10 MERAH", () => {
    const a11 = fill(7, 2);
    a11[0] = 1;
    a11[1] = 1;
    a11[3] = 1;
    a11[4] = 1;
    const r11 = computeFit(fitItems(a11, 1, 0));
    expect(r11.score).toBe(11);
    expect(r11.status).toBe<Rag>("KUNING");

    const a10 = fill(7, 2);
    a10[0] = 1;
    a10[1] = 1;
    a10[2] = 1;
    a10[3] = 1;
    a10[4] = 1;
    const r10 = computeFit(fitItems(a10, 1, 0));
    expect(r10.score).toBe(10);
    expect(r10.status).toBe<Rag>("MERAH");
  });
});

describe("parseTemperature", () => {
  it("terima koma dan titik", () => {
    expect(parseTemperature("37,5")).toBe(37.5);
    expect(parseTemperature("37.5")).toBe(37.5);
    expect(parseTemperature(36.1)).toBe(36.1);
  });

  it("bulatkan 1 desimal", () => {
    expect(parseTemperature("36,149")).toBe(36.1);
    expect(parseTemperature("37,45")).toBe(37.5);
  });

  it("tolak di luar rentang dan bukan angka", () => {
    expect(parseTemperature("29,9")).toBeNull();
    expect(parseTemperature("45,1")).toBeNull();
    expect(parseTemperature("abc")).toBeNull();
    expect(parseTemperature("")).toBeNull();
  });
});

describe("temperatureScore", () => {
  it("batas 37,2 / 37,3 / 37,5", () => {
    expect(temperatureScore(37.2)).toBe(2);
    expect(temperatureScore(37.3)).toBe(1);
    expect(temperatureScore(37.4)).toBe(1);
    expect(temperatureScore(37.5)).toBe(0);
    expect(temperatureScore(38.9)).toBe(0);
  });

  it("batas 36,1 / 36,0 / 35,5 / 35,4", () => {
    expect(temperatureScore(36.1)).toBe(2);
    expect(temperatureScore(36)).toBe(1);
    expect(temperatureScore(35.5)).toBe(1);
    expect(temperatureScore(35.4)).toBe(0);
  });
});

describe("temperatureNote", () => {
  it("membedakan demam dan suhu terlalu rendah", () => {
    expect(temperatureNote(36.8)).toBe("Normal");
    expect(temperatureNote(37.3)).toBe("Ambang batas");
    expect(temperatureNote(36.0)).toBe("Ambang batas");
    expect(temperatureNote(37.6)).toBe("Indikasi demam");
    expect(temperatureNote(34.9)).toBe("Suhu tubuh terlalu rendah");
  });
});

describe("finalStatus matriks 9 kombinasi", () => {
  const cases: Array<[Rag, Rag, string]> = [
    ["HIJAU", "HIJAU", "SIAP_JALAN"],
    ["HIJAU", "KUNING", "HOLD"],
    ["HIJAU", "MERAH", "TIDAK_JALAN"],
    ["KUNING", "HIJAU", "HOLD"],
    ["KUNING", "KUNING", "HOLD"],
    ["KUNING", "MERAH", "TIDAK_JALAN"],
    ["MERAH", "HIJAU", "TIDAK_JALAN"],
    ["MERAH", "KUNING", "TIDAK_JALAN"],
    ["MERAH", "MERAH", "TIDAK_JALAN"],
  ];

  it.each(cases)("VRC %s + FIT %s = %s", (vrc, fit, expected) => {
    expect(finalStatus(vrc, fit)).toBe(expected);
  });
});
