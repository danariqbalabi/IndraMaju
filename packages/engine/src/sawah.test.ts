import { describe, expect, it } from "vitest";
import { batasiLuas, berasPerHa, gabahPerHa, hitungSawahHilang, ikonOrang, langkahHitungSawah, petakAtap, rasioBeras, skenarioPrediksi } from "./sawah";

describe("simulator sawah hilang (PRD 6.4)", () => {
  it("angka per hektare sesuai PRD", () => {
    expect(gabahPerHa()).toBeCloseTo(12.72, 2);
    expect(rasioBeras()).toBeCloseTo(0.576, 3);
    expect(berasPerHa()).toBeCloseTo(7.33, 2);
  });

  it("1 ha: sekitar 12,7 ton gabah, 7,3 ton beras, 79 orang", () => {
    expect(hitungSawahHilang(1)).toMatchObject({ gabah_ton: 12.7, beras_ton: 7.3, orang: 79 });
  });

  it("2 ha: 25,4 ton, 14,7 ton, 159 orang (alur demo menit 1:45)", () => {
    expect(hitungSawahHilang(2)).toMatchObject({ gabah_ton: 25.4, beras_ton: 14.7, orang: 159 });
  });

  it("5 ha 396 orang dan 12 ha 951 orang (brief desain adegan 2)", () => {
    expect(hitungSawahHilang(5).orang).toBe(396);
    expect(hitungSawahHilang(12).orang).toBe(951);
  });

  it("luas dibatasi 0,1 sampai 50 ha, input aneh tidak merusak", () => {
    expect(batasiLuas(0)).toBe(0.1);
    expect(batasiLuas(-3)).toBe(0.1);
    expect(batasiLuas(999)).toBe(50);
    expect(batasiLuas(Number.NaN)).toBe(0.1);
    expect(hitungSawahHilang(999).luas_ha).toBe(50);
  });

  it("label tetap", () => {
    expect(hitungSawahHilang(3).label).toBe("Perkiraan dari rata-rata kabupaten 2025");
  });

  it("prediksi 1.602,73 ha setara sekitar 127 ribu orang", () => {
    const p = skenarioPrediksi();
    expect(Math.round(p.orang / 1000)).toBe(127);
  });

  it("tiga langkah hitung memuat sumber", () => {
    const l = langkahHitungSawah();
    expect(l).toHaveLength(3);
    expect(l[2]!.nilai).toBe(79);
    expect(l.every((x) => x.sumber.rujukan.length > 0)).toBe(true);
  });

  it("petak atap mengikuti bagian 0-1", () => {
    expect(petakAtap(0, 100)).toBe(0);
    expect(petakAtap(0.5, 100)).toBe(50);
    expect(petakAtap(1, 100)).toBe(100);
    expect(petakAtap(2, 100)).toBe(100);
    expect(petakAtap(-1, 100)).toBe(0);
  });

  it("ikon orang paling banyak 40, kelompok sepuluh", () => {
    expect(ikonOrang(0)).toBe(0);
    expect(ikonOrang(79)).toBe(8);
    expect(ikonOrang(5000)).toBe(40);
  });
});
