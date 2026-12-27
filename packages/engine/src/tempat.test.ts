import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cocokkanTempat, type Tempat } from "./tempat";
import { diIndramayu } from "./wilayah";

const daftar = JSON.parse(readFileSync(new URL("../../../public/data/tempat.json", import.meta.url), "utf8")) as Tempat[];
const pertama = (q: string) => cocokkanTempat(daftar, q).hasil[0]?.nama;

describe("daftar nama tempat cadangan", () => {
  it("semua 31 kecamatan ketemu persis dan semua titiknya di dalam kabupaten", () => {
    const kecamatan = "Anjatan,Arahan,Balongan,Bangodua,Bongas,Cantigi,Cikedung,Gabuswetan,Gantar,Haurgeulis,Indramayu,Jatibarang,Juntinyuat,Kandanghaur,Karangampel,Kedokan Bunder,Kertasemaya,Krangkeng,Kroya,Lelea,Lohbener,Losarang,Pasekan,Patrol,Sindang,Sliyeg,Sukagumiwang,Sukra,Terisi,Tukdana,Widasari".split(",");
    for (const k of kecamatan) expect(cocokkanTempat(daftar, k), k).toMatchObject({ persis: true, hasil: expect.arrayContaining([expect.objectContaining({ nama: k })]) });
    for (const k of kecamatan) expect(pertama(k), k).toBe(k);
    for (const t of daftar) expect(diIndramayu(t.titik), t.nama).toBe(true);
  });

  it("awalan, huruf besar, dan spasi tidak berpengaruh", () => {
    expect(pertama("losarang")).toBe("Losarang");
    expect(pertama("Desa Karangsong")).toBe("Karangsong");
    expect(pertama("Kec. Losarang, Kabupaten Indramayu")).toBe("Losarang");
    expect(pertama("kedokanbunder")).toBe("Kedokan Bunder");
    expect(pertama("Indramayu")).toBe("Indramayu");
  });

  it("belum selesai diketik memberi saran, tapi tidak dianggap persis", () => {
    const r = cocokkanTempat(daftar, "Losar");
    expect(r.persis).toBe(false);
    expect(r.hasil[0]?.nama).toBe("Losarang");
  });

  it("alamat jalan dan tempat asing tidak dipaksa cocok", () => {
    for (const q of ["Jalan Jatibarang", "Jakarta", "zzqqxx", "in"]) expect(cocokkanTempat(daftar, q).hasil, q).toEqual([]);
  });
});
