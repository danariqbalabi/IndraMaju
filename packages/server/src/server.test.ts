import { describe, expect, it } from "vitest";
import { csv } from "./csv";
import { hapusExifJpeg, hashPerangkat } from "./media";

describe("csv", () => {
  it("escape petik, koma, dan cegah formula injection", () => {
    const out = csv([{ a: 'x,"y"', b: "=HYPERLINK()", c: null }]);
    expect(out).toBe('a,b,c\n"x,""y""",\'=HYPERLINK(),\n');
  });
});

describe("hapus EXIF", () => {
  it("membuang APP1 dan mempertahankan segmen lain", () => {
    const soi = [0xff, 0xd8];
    const app0 = [0xff, 0xe0, 0x00, 0x04, 0x4a, 0x46];
    const app1 = [0xff, 0xe1, 0x00, 0x06, 0x45, 0x78, 0x69, 0x66]; // "Exif" (berisi GPS di file asli)
    const sos = [0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0xff, 0xd9];
    const out = hapusExifJpeg(new Uint8Array([...soi, ...app0, ...app1, ...sos]));
    expect([...out]).toEqual([...soi, ...app0, ...sos]);
  });
  it("file non-JPEG tidak diubah", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    expect(hapusExifJpeg(png)).toBe(png);
  });
});

describe("hash perangkat", () => {
  it("deterministik dan bergantung salt", async () => {
    const a = await hashPerangkat("perangkat-uji-123456", "s1");
    expect(a).toHaveLength(64);
    expect(await hashPerangkat("perangkat-uji-123456", "s1")).toBe(a);
    expect(await hashPerangkat("perangkat-uji-123456", "s2")).not.toBe(a);
  });
});
