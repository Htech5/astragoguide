import { z } from "zod";
import { prisma } from "./db";
import {
  DEFAULT_FIT_THRESHOLDS,
  DEFAULT_TEMP_THRESHOLDS,
  DEFAULT_VRC_THRESHOLDS,
  type FitThresholds,
  type TempThresholds,
  type VrcThresholds,
} from "./scoring";

export const VrcThresholdSchema = z.object({
  greenPercent: z.number().min(1).max(100),
  yellowPercent: z.number().min(0).max(100),
});

export const FitThresholdSchema = z.object({
  greenScore: z.number().int().min(1).max(100),
  yellowScore: z.number().int().min(0).max(100),
});

export const TempThresholdSchema = z.object({
  normalMin: z.number().min(30).max(45),
  normalMax: z.number().min(30).max(45),
  warnLowMin: z.number().min(30).max(45),
  feverMin: z.number().min(30).max(45),
});

export interface AppSettings {
  guideVideoUrl: string;
  guidePdfUrl: string;
  guidePdfName: string;
  vrc: VrcThresholds;
  fit: FitThresholds;
  temp: TempThresholds;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function getSettings(): Promise<AppSettings> {
  const rows = await prisma.setting.findMany();
  const map = new Map(rows.map((r) => [r.key, r.value as unknown]));

  const vrc = VrcThresholdSchema.safeParse(map.get("vrcThresholds"));
  const fit = FitThresholdSchema.safeParse(map.get("fitThresholds"));
  const temp = TempThresholdSchema.safeParse(map.get("tempThresholds"));

  return {
    guideVideoUrl: asString(map.get("guideVideoUrl")),
    guidePdfUrl: asString(map.get("guidePdfUrl")),
    guidePdfName: asString(map.get("guidePdfName")),
    vrc: vrc.success ? vrc.data : DEFAULT_VRC_THRESHOLDS,
    fit: fit.success ? fit.data : DEFAULT_FIT_THRESHOLDS,
    temp: temp.success ? temp.data : DEFAULT_TEMP_THRESHOLDS,
  };
}

export async function setSetting(key: string, value: unknown) {
  await prisma.setting.upsert({
    where: { key },
    update: { value: value as never },
    create: { key, value: value as never },
  });
}
