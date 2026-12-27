// Ambil data mentah Indramayu dari OpenStreetMap (ODbL) lewat Overpass: batas kecamatan,
// sungai, dan garis pantai. Overpass publik sering penuh, jadi skrip mencoba beberapa mirror
// dan menyimpan hasil di scripts/.cache/osm/ supaya tidak perlu mengambil ulang.
// Pakai: node scripts/fetch-osm.mjs
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const UA = "indramaju-data-script/0.1";
const CACHE = new URL("./.cache/osm/", import.meta.url);
const MIRROR = [
  "https://z.overpass-api.de/api/interpreter",
  "https://overpass-api.de/api/interpreter",
  "https://lz4.overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
/** Relasi OSM Kabupaten Indramayu (3600000000 + id area) */
const AREA = "area(id:3610751558)->.kab;";

const KECAMATAN = [
  "Anjatan", "Arahan", "Balongan", "Bangodua", "Bongas", "Cantigi", "Cikedung", "Gabuswetan", "Gantar", "Haurgeulis", "Indramayu",
  "Jatibarang", "Juntinyuat", "Kandanghaur", "Karangampel", "Kedokan Bunder", "Kertasemaya", "Krangkeng", "Kroya", "Lelea", "Lohbener",
  "Losarang", "Pasekan", "Patrol", "Sindang", "Sliyeg", "Sukagumiwang", "Sukra", "Terisi", "Tukdana", "Widasari",
];

const KUERI = {
  // OSM hanya punya 5 dari 31 batas kecamatan Indramayu, jadi yang diambil titik pusat (place) tiap kecamatan.
  pusat: `[out:json][timeout:120];${AREA}node(area.kab)["place"~"^(town|city|village|suburb)$"]["name"~"^(${KECAMATAN.join("|")})$"];out;`,
  // Nama desa dan kecamatan untuk pencarian, supaya tetap jalan saat layanan alamat sedang mati
  tempat: `[out:json][timeout:120];${AREA}node(area.kab)["place"~"^(city|town|village|hamlet)$"]["name"];out;`,
  sungai: `[out:json][timeout:120];${AREA}way(area.kab)["waterway"~"^(river|canal)$"]["name"];out geom;`,
  // Poligon permukaan air: dipakai mengukur jarak garis tengah sungai ke tepi air (offset), lihat build-data.mjs
  air: `[out:json][timeout:120];${AREA}(way(area.kab)["natural"="water"]["water"~"^(river|canal|stream)$"];way(area.kab)["waterway"="riverbank"];relation(area.kab)["natural"="water"]["water"~"^(river|canal|stream)$"];way(area.kab)["natural"="water"][!"water"];);out geom;`,
  pantai: `[out:json][timeout:120];${AREA}way(-6.6,107.7,-6.0,108.7)["natural"="coastline"];out geom;`,
};

const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

async function ambil(nama, kueri) {
  const f = new URL(`${nama}.json`, CACHE);
  if (existsSync(f)) {
    console.log(`${nama}: dari cache`);
    return JSON.parse(await readFile(f, "utf8"));
  }
  for (let putaran = 0; putaran < 4; putaran++) {
    for (const url of MIRROR) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ data: kueri }),
          signal: AbortSignal.timeout(150_000),
        });
        const teks = await res.text();
        if (res.ok && teks.startsWith("{")) {
          const j = JSON.parse(teks);
          if (j.elements) {
            await writeFile(f, JSON.stringify(j));
            console.log(`${nama}: ${j.elements.length} elemen dari ${new URL(url).host}`);
            return j;
          }
        }
        console.log(`${nama}: ${new URL(url).host} -> ${res.status}`);
      } catch (e) {
        console.log(`${nama}: ${new URL(url).host} gagal (${e.message})`);
      }
    }
    await tidur(4000 * (putaran + 1));
  }
  throw new Error(`gagal mengambil ${nama}`);
}

await mkdir(CACHE, { recursive: true });
for (const [nama, kueri] of Object.entries(KUERI)) await ambil(nama, kueri);
console.log("selesai. Lanjut: npm run data:build");
