import { describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { BCRYPT_COST, hashPassword, verifyPassword } from "./password";

describe("verifyPassword", () => {
  it("menolak password salah", async () => {
    const hash = await hashPassword("benar123");
    expect(await verifyPassword("salah123", hash)).toEqual({ ok: false });
  });

  it("menerima hash cost sekarang tanpa menulis ulang", async () => {
    const hash = await hashPassword("benar123");
    expect(await verifyPassword("benar123", hash)).toEqual({ ok: true });
  });

  it("menerima hash cost lama dan mengembalikan hash cost sekarang", async () => {
    const legacy = await bcrypt.hash("benar123", BCRYPT_COST + 2);
    const result = await verifyPassword("benar123", legacy);
    expect(result.ok).toBe(true);
    expect(result.rehashed).toBeDefined();
    expect(bcrypt.getRounds(result.rehashed!)).toBe(BCRYPT_COST);
    expect(await bcrypt.compare("benar123", result.rehashed!)).toBe(true);
  });
});
