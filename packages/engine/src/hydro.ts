// Simulator dampak hidrologi (M7). Simulasi edukatif, hanya untuk tangkapan kecil.
import type { Channel, HydroInput, HydroResult, HydroSimulation } from "../types";
import { HIDRO } from "./rules";

/** Kirpich: t_c = 0,0195 · L^0,77 · S^-0,385 (menit), L dalam m, S dalam m/m */
export function waktuKonsentrasi(L_m: number, S: number): number {
  if (L_m <= 0 || S <= 0) throw new Error("L dan S harus > 0");
  return 0.0195 * L_m ** 0.77 * S ** -0.385;
}

/** Mononobe: I = R24/24 · (24/t_c)^(2/3) (mm/jam), t_c dalam jam */
export function intensitasHujan(r24_mm: number, tc_jam: number): number {
  return (r24_mm / 24) * (24 / tc_jam) ** (2 / 3);
}

/** Koefisien limpasan komposit dari KDB (0–1) */
export function koefLimpasan(kdb: number, c_kedap = HIDRO.c_kedap, c_lolos = HIDRO.c_lolos): number {
  return kdb * c_kedap + (1 - kdb) * c_lolos;
}

/** Metode rasional: Q = 0,278 · C · I · A (m³/s), A dalam km² */
export function debitRasional(C: number, I_mm_jam: number, A_km2: number): number {
  return 0.278 * C * I_mm_jam * A_km2;
}

/** Manning penampang persegi: Q = (1/n) · A · R^(2/3) · S^(1/2) */
export function kapasitasSaluran(ch: Channel): number {
  const A = ch.lebar_m * ch.tinggi_m;
  const R = A / (ch.lebar_m + 2 * ch.tinggi_m);
  return (1 / ch.manning_n) * A * R ** (2 / 3) * Math.sqrt(ch.kemiringan);
}

export function hitungDebit(input: HydroInput): HydroResult {
  const tc_menit = waktuKonsentrasi(input.panjang_lintasan_m, input.kemiringan_lahan);
  const intensitas_mm_jam = intensitasHujan(input.r24_mm, tc_menit / 60);
  const koef_limpasan = koefLimpasan(input.kdb);
  return { tc_menit, intensitas_mm_jam, koef_limpasan, debit_m3_s: debitRasional(koef_limpasan, intensitas_mm_jam, input.luas_km2) };
}

/**
 * Bandingkan ΣQ semua proyek dalam satu tangkapan dengan kapasitas saluran hilir.
 * Satu proyek = mode tunggal; beberapa proyek = mode kumulatif.
 */
export function simulasi(proyek: (HydroInput & { label: string })[], saluran: Channel): HydroSimulation {
  const hasil = proyek.map((p) => ({ label: p.label, ...hitungDebit(p) }));
  const total = hasil.reduce((a, h) => a + h.debit_m3_s, 0);
  const kapasitas = kapasitasSaluran(saluran);
  const luasTotal = proyek.reduce((a, p) => a + p.luas_km2, 0);
  const sim: HydroSimulation = {
    proyek: hasil,
    total_debit_m3_s: total,
    kapasitas_m3_s: kapasitas,
    rasio: total / kapasitas,
  };
  if (luasTotal > HIDRO.batas_luas_rasional_km2) {
    sim.peringatan = `Luas tangkapan ${luasTotal.toFixed(2)} km² melewati batas metode rasional (${HIDRO.batas_luas_rasional_km2} km², [cek]). Hasil makin tidak akurat.`;
  }
  return sim;
}
