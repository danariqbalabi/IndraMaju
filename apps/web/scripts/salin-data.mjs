// Salin public/data (root monorepo) ke apps/web/public/data supaya ikut disajikan Next.js/Vercel.
// Sumber kebenaran tetap public/data di root; salinan ini di-ignore git.
import { cpSync, rmSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const asal = fileURLToPath(new URL("../../../public/data", import.meta.url));
const tujuan = fileURLToPath(new URL("../public/data", import.meta.url));
if (!existsSync(asal)) throw new Error(`public/data tidak ditemukan di ${asal}`);
rmSync(tujuan, { recursive: true, force: true });
cpSync(asal, tujuan, { recursive: true });
console.log(`data disalin: ${asal} -> ${tujuan}`);
