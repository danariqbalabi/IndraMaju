// Foto bukti digambar ulang ke JPEG di browser sebelum diunggah (server hanya menerima JPEG).
// Menggambar ulang lewat canvas sekaligus membuang semua metadata (EXIF/GPS) dan mengecilkan ukuran.

const SISI_MAKS = 2048;

export async function jadikanJpeg(berkas: File, batasByte: number): Promise<File> {
  const gambar = await createImageBitmap(berkas, { imageOrientation: "from-image" });
  const skala = Math.min(1, SISI_MAKS / Math.max(gambar.width, gambar.height));
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.round(gambar.width * skala);
  kanvas.height = Math.round(gambar.height * skala);
  const ctx = kanvas.getContext("2d");
  if (!ctx) throw new Error("kanvas");
  // latar putih supaya PNG transparan tidak jadi hitam
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, kanvas.width, kanvas.height);
  ctx.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  gambar.close();

  for (const kualitas of [0.86, 0.74, 0.6]) {
    const blob = await new Promise<Blob | null>((r) => kanvas.toBlob(r, "image/jpeg", kualitas));
    if (blob && blob.size <= batasByte) {
      const nama = berkas.name.replace(/\.[^.]+$/, "") || "foto";
      return new File([blob], `${nama}.jpg`, { type: "image/jpeg" });
    }
  }
  throw new Error("terlalu_besar");
}

/** Area yang diburamkan, dalam pecahan lebar/tinggi foto (0–1) supaya lepas dari ukuran tampilan */
export type AreaBuram = { x: number; y: number; w: number; h: number; otomatis?: boolean };

/**
 * Buramkan satu area di kanvas: perkecil isinya ±1/18 lalu perbesar lagi dengan smoothing.
 * Hasilnya lembut seperti blur, tapi tetap jalan di browser yang belum punya ctx.filter (Safari lama).
 */
function buramkanArea(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const kecil = document.createElement("canvas");
  kecil.width = Math.max(2, Math.round(w / 18));
  kecil.height = Math.max(2, Math.round(h / 18));
  const k = kecil.getContext("2d");
  if (!k) return;
  k.imageSmoothingEnabled = true;
  k.imageSmoothingQuality = "high";
  k.drawImage(ctx.canvas, x, y, w, h, 0, 0, kecil.width, kecil.height);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(kecil, 0, 0, kecil.width, kecil.height, x, y, w, h);
  ctx.restore();
}

/** Gambar foto ke kanvas lalu buramkan semua area */
export function gambarDenganBuram(ctx: CanvasRenderingContext2D, img: CanvasImageSource, W: number, H: number, area: AreaBuram[]) {
  ctx.drawImage(img, 0, 0, W, H);
  for (const a of area) buramkanArea(ctx, a.x * W, a.y * H, a.w * W, a.h * H);
}

/** Hasil akhir yang diunggah: JPEG ukuran penuh dengan area sudah diburamkan */
export async function terapkanBuram(berkas: File, area: AreaBuram[], batasByte: number): Promise<File> {
  if (area.length === 0) return berkas;
  const gambar = await createImageBitmap(berkas);
  const kanvas = document.createElement("canvas");
  kanvas.width = gambar.width;
  kanvas.height = gambar.height;
  const ctx = kanvas.getContext("2d");
  if (!ctx) throw new Error("kanvas");
  gambarDenganBuram(ctx, gambar, gambar.width, gambar.height, area);
  gambar.close();
  for (const kualitas of [0.86, 0.74, 0.6]) {
    const blob = await new Promise<Blob | null>((r) => kanvas.toBlob(r, "image/jpeg", kualitas));
    if (blob && blob.size <= batasByte) return new File([blob], berkas.name, { type: "image/jpeg" });
  }
  throw new Error("terlalu_besar");
}

type PendeteksiWajah = { detect: (s: ImageBitmapSource) => Promise<{ boundingBox: DOMRectReadOnly }[]> };

/**
 * Deteksi wajah otomatis bila browser punya FaceDetector bawaan (Chrome di Android/macOS/ChromeOS).
 * Tidak ada → kembalikan [] dan pelapor menandai sendiri. Kotak diperlebar 25% supaya rambut/dagu ikut.
 */
export async function deteksiWajah(berkas: File): Promise<AreaBuram[]> {
  const FD = (globalThis as { FaceDetector?: new (o: { fastMode: boolean; maxDetectedFaces: number }) => PendeteksiWajah }).FaceDetector;
  if (!FD) return [];
  try {
    const gambar = await createImageBitmap(berkas);
    const wajah = await new FD({ fastMode: true, maxDetectedFaces: 12 }).detect(gambar);
    const { width: W, height: H } = gambar;
    gambar.close();
    return wajah.map(({ boundingBox: b }) => {
      const px = b.width * 0.25;
      const py = b.height * 0.25;
      const x = Math.max(0, b.x - px);
      const y = Math.max(0, b.y - py);
      return { x: x / W, y: y / H, w: Math.min(W - x, b.width + 2 * px) / W, h: Math.min(H - y, b.height + 2 * py) / H, otomatis: true };
    });
  } catch {
    return [];
  }
}
