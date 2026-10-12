import { describe, expect, it } from "vitest";
import { formatWait, lockSecondsFor, MAX_LOCK_SECONDS } from "./lockout";

describe("lockSecondsFor", () => {
  it("dua kegagalan pertama tidak mengunci", () => {
    expect(lockSecondsFor(0)).toBe(0);
    expect(lockSecondsFor(1)).toBe(0);
    expect(lockSecondsFor(2)).toBe(0);
  });

  it("kegagalan ketiga mengunci 1 menit, lalu berlipat dua", () => {
    expect(lockSecondsFor(3)).toBe(60);
    expect(lockSecondsFor(4)).toBe(120);
    expect(lockSecondsFor(5)).toBe(240);
    expect(lockSecondsFor(6)).toBe(480);
  });

  it("dibatasi 60 menit", () => {
    expect(lockSecondsFor(20)).toBe(MAX_LOCK_SECONDS);
  });
});

describe("formatWait", () => {
  it("detik di bawah satu menit, selebihnya dibulatkan ke menit", () => {
    expect(formatWait(45)).toBe("45 detik");
    expect(formatWait(60)).toBe("1 menit");
    expect(formatWait(61)).toBe("2 menit");
    expect(formatWait(480)).toBe("8 menit");
  });
});
