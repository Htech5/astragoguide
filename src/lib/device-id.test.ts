import { beforeAll, describe, expect, it } from "vitest";
import { readSignedDeviceId, signDeviceId } from "./device-id";

beforeAll(() => {
  process.env.AUTH_SECRET = "a".repeat(32);
});

describe("tanda tangan id perangkat", () => {
  it("menerima id yang kita terbitkan sendiri", async () => {
    const token = await signDeviceId("perangkat-1");
    expect(await readSignedDeviceId(token)).toBe("perangkat-1");
  });

  it("menolak cookie karangan, jadi penyerang jatuh ke jalur ketat per IP", async () => {
    expect(await readSignedDeviceId("perangkat-karangan")).toBeNull();
    expect(await readSignedDeviceId(undefined)).toBeNull();
  });

  it("menolak token yang ditandatangani kunci lain", async () => {
    const token = await signDeviceId("perangkat-1");
    process.env.AUTH_SECRET = "b".repeat(32);
    expect(await readSignedDeviceId(token)).toBeNull();
    process.env.AUTH_SECRET = "a".repeat(32);
  });
});
