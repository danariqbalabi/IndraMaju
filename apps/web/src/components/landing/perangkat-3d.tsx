"use client";

import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Html, Lightformer, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { MotionValue } from "framer-motion";
import { LAYAR } from "./layar";

// Laptop + HP dibangun dari geometri Three.js (tanpa file model luar, jadi nggak ada urusan lisensi/merek).
// Satuan dunia ≈ 1 = 10 cm. Gerak dikendalikan progres scroll (0–1) dari BagianPerangkat.
// Isi layar = tangkapan layar asli aplikasi (halaman /peta?proyek=a di laptop dan HP),
// ditempel lewat <Html transform>. Kasusnya sama di kedua perangkat: satu aplikasi yang menyesuaikan layar.

const ALUMINIUM = "#3b464a";
const BEZEL = "#05080a";

// Model dibangun dalam satuan kecil lalu seluruh adegan diperbesar 100×. Alasannya: <Html transform>
// memetakan satuan dunia langsung ke piksel CSS; dengan satuan kecil, selisih setengah piksel di
// titik perspektif ikut diperbesar ~130× dan isi layar meleset puluhan piksel dari panelnya.
const SKALA = 100;

// ukuran layar di dunia vs di DOM; distanceFactor = lebar_dunia × 400 / lebar_px (rumus skala drei Html; skala grup ikut terbawa)
const LAPTOP = { lebar: 3.16, tinggi: 1.98, px: 1100 };
const HP = { lebar: 0.9, tinggi: 1.9, px: 300 };

const halus = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
const lerp = THREE.MathUtils.lerp;

/* ---------- laptop ---------- */

function Keyboard() {
  const kolom = 13;
  const baris = 5;
  const posisi = useMemo(() => {
    const m = new THREE.Matrix4();
    const daftar: THREE.Matrix4[] = [];
    for (let r = 0; r < baris; r++)
      for (let c = 0; c < kolom; c++) {
        // baris bawah: spasi panjang di tengah
        if (r === baris - 1 && c > 3 && c < 9 && c !== 6) continue;
        const lebar = r === baris - 1 && c === 6 ? 5 : 1;
        m.compose(
          new THREE.Vector3((c - (kolom - 1) / 2) * 0.205, 0, (r - (baris - 1) / 2) * 0.2),
          new THREE.Quaternion(),
          new THREE.Vector3(lebar === 5 ? 5.6 : 1, 1, 1),
        );
        daftar.push(m.clone());
      }
    return daftar;
  }, []);

  return (
    <instancedMesh
      ref={(el) => {
        if (!el) return;
        posisi.forEach((m, i) => el.setMatrixAt(i, m));
        el.instanceMatrix.needsUpdate = true;
      }}
      args={[undefined, undefined, posisi.length]}
      position={[0, 0.071, -0.32]}
    >
      <boxGeometry args={[0.175, 0.014, 0.17]} />
      <meshStandardMaterial color="#141b1e" roughness={0.65} metalness={0.2} />
    </instancedMesh>
  );
}

/** Lambang "u" sungai di punggung tutup laptop, menyala tipis. */
function LambangU() {
  const geo = useMemo(() => {
    const kurva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.16, 0.16, 0),
      new THREE.Vector3(-0.15, -0.04, 0),
      new THREE.Vector3(0, -0.16, 0),
      new THREE.Vector3(0.15, -0.04, 0),
      new THREE.Vector3(0.16, 0.16, 0),
    ]);
    return new THREE.TubeGeometry(kurva, 48, 0.018, 12, false);
  }, []);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color="#9ed3a6" emissive="#7fb685" emissiveIntensity={1.6} toneMapped={false} />
    </mesh>
  );
}

function Laptop({ kemajuan, kurangiGerak }: { kemajuan: MotionValue<number>; kurangiGerak: boolean }) {
  const tutup = useRef<THREE.Group>(null);
  const cahayaLayar = useRef<THREE.MeshBasicMaterial>(null);
  const isi = useRef<HTMLDivElement>(null);
  const [layarHidup, setLayarHidup] = useState(kurangiGerak);

  useFrame(() => {
    const p = kurangiGerak ? 1 : kemajuan.get();
    const buka = halus(0.02, 0.42, p);
    // tertutup = tutup rebah ke depan (+90°), terbuka = sedikit condong ke belakang
    if (tutup.current) tutup.current.rotation.x = lerp(Math.PI / 2 - 0.015, -0.3, buka);
    const nyala = halus(0.3, 0.5, p);
    if (cahayaLayar.current) cahayaLayar.current.opacity = nyala * 0.9;
    if (isi.current) isi.current.style.opacity = String(halus(0.38, 0.52, p));
    // isi layar baru dipasang saat tutup hampir terbuka, biar animasi di dalamnya mulai pas kelihatan
    if (!layarHidup && p > 0.34) setLayarHidup(true);
  });

  return (
    <group>
      {/* badan bawah */}
      <RoundedBox args={[3.4, 0.13, 2.3]} radius={0.06} smoothness={4} position={[0, 0, 0]}>
        <meshPhysicalMaterial color={ALUMINIUM} metalness={0.85} roughness={0.34} clearcoat={0.3} />
      </RoundedBox>
      <Keyboard />
      {/* trackpad */}
      <RoundedBox args={[1.25, 0.01, 0.72]} radius={0.004} position={[0, 0.066, 0.66]}>
        <meshPhysicalMaterial color="#465256" metalness={0.6} roughness={0.25} clearcoat={0.6} />
      </RoundedBox>

      {/* tutup: berengsel di tepi belakang badan */}
      <group ref={tutup} position={[0, 0.065, -1.13]} rotation={[Math.PI / 2, 0, 0]}>
        <RoundedBox args={[3.4, 2.22, 0.075]} radius={0.05} smoothness={4} position={[0, 1.11, -0.0375]}>
          <meshPhysicalMaterial color={ALUMINIUM} metalness={0.85} roughness={0.32} clearcoat={0.3} />
        </RoundedBox>
        {/* bezel + layar */}
        <mesh position={[0, 1.11, 0.0015]}>
          <planeGeometry args={[3.32, 2.14]} />
          <meshStandardMaterial color={BEZEL} roughness={0.15} metalness={0.4} />
        </mesh>
        <mesh position={[0, 1.13, 0.003]}>
          <planeGeometry args={[LAPTOP.lebar, LAPTOP.tinggi]} />
          <meshBasicMaterial ref={cahayaLayar} color="#0c1a1d" transparent opacity={0} />
        </mesh>
        {layarHidup && (
          <Html
            transform
            position={[0, 1.13, 0.005]}
            distanceFactor={(LAPTOP.lebar * 400) / LAPTOP.px}
            zIndexRange={[10, 0]}
            style={{ pointerEvents: "none" }}
          >
            <div
              ref={isi}
              aria-hidden
              className="overflow-hidden bg-canvas"
              style={{ width: LAPTOP.px, height: (LAPTOP.px * LAPTOP.tinggi) / LAPTOP.lebar, opacity: 0 }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LAYAR.laptop} alt="" draggable={false} className="size-full object-cover object-top" />
            </div>
          </Html>
        )}
        {/* punggung tutup */}
        <group position={[0, 1.11, -0.078]} rotation={[0, Math.PI, 0]}>
          <LambangU />
        </group>
      </group>
    </group>
  );
}

/* ---------- HP ---------- */

function Hp({ kemajuan, kurangiGerak }: { kemajuan: MotionValue<number>; kurangiGerak: boolean }) {
  const grup = useRef<THREE.Group>(null);
  const [layarHidup, setLayarHidup] = useState(kurangiGerak);

  useFrame(({ clock, size }) => {
    const p = kurangiGerak ? 1 : kemajuan.get();
    const masuk = halus(0.45, 0.8, p);
    const g = grup.current;
    if (!g) return;
    const apung = kurangiGerak ? 0 : Math.sin(clock.elapsedTime * 1.1) * 0.05;
    // layar potret (HP): HP berdiri di depan pojok kanan laptop, bukan di sampingnya, supaya adegan muat tanpa mengecil
    if (size.width / size.height < 1)
      g.position.set(lerp(3.6, 1.2, masuk), lerp(0.1, 0.55, masuk) + apung, lerp(1.4, 1.55, masuk));
    else g.position.set(lerp(5.2, 2.35, masuk), lerp(0.2, 1.05, masuk) + apung, lerp(0.4, 0.95, masuk));
    g.rotation.set(lerp(0.3, -0.06, masuk), lerp(-1.4, -0.42, masuk), lerp(-0.4, 0.06, masuk));
    g.visible = masuk > 0.001;
    if (!layarHidup && masuk > 0.6) setLayarHidup(true);
  });

  return (
    <group ref={grup} visible={false}>
      <RoundedBox args={[1.0, 2.05, 0.09]} radius={0.04} smoothness={4}>
        <meshPhysicalMaterial color="#20292c" metalness={0.9} roughness={0.28} clearcoat={0.8} />
      </RoundedBox>
      <mesh position={[0, 0, 0.0455]}>
        <planeGeometry args={[0.96, 2.0]} />
        <meshStandardMaterial color={BEZEL} roughness={0.1} metalness={0.3} />
      </mesh>
      {layarHidup && (
        <Html
          transform
          position={[0, 0, 0.047]}
          distanceFactor={(HP.lebar * 400) / HP.px}
          zIndexRange={[20, 11]}
          style={{ pointerEvents: "none" }}
        >
          <div
            aria-hidden
            className="overflow-hidden rounded-[34px] bg-canvas"
            style={{ width: HP.px, height: (HP.px * HP.tinggi) / HP.lebar, backfaceVisibility: "hidden" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LAYAR.hp} alt="" draggable={false} className="size-full object-cover object-top" />
          </div>
        </Html>
      )}
    </group>
  );
}

/* ---------- adegan ---------- */

function Rig({ kemajuan, kurangiGerak }: { kemajuan: MotionValue<number>; kurangiGerak: boolean }) {
  const rig = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const p = kurangiGerak ? 1 : kemajuan.get();
    const t = halus(0, 0.6, p);
    const g = rig.current;
    if (!g) return;
    const px = kurangiGerak ? 0 : state.pointer.x;
    const py = kurangiGerak ? 0 : state.pointer.y;
    // dari atas-samping (tertutup) ke hampir frontal (terbuka); kursor menggoyang sedikit
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, lerp(-0.7, -0.08, t) + px * 0.12, 4, delta);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, lerp(0.5, 0.08, t) - py * 0.05, 4, delta);
    g.position.y = lerp(-0.6, -0.15, t);

    // layar potret (HP): kamera mundur sedikit dan membidik tengah laptop (HP berdiri di depannya)
    const { camera, size } = state;
    const potret = size.width / size.height < 1;
    camera.position.z = THREE.MathUtils.damp(camera.position.z, (potret ? 10.6 : 7.4) * SKALA, 3, delta);
    camera.lookAt((potret ? -0.3 : 0.35) * SKALA, (potret ? 0.6 : 0.75) * SKALA, 0);
  });

  return (
    <group ref={rig} position={[-0.35, 0, 0]}>
      <Laptop kemajuan={kemajuan} kurangiGerak={kurangiGerak} />
      <Hp kemajuan={kemajuan} kurangiGerak={kurangiGerak} />
      <ContactShadows position={[0.35, -0.07, 0]} opacity={0.55} scale={12} blur={2.6} far={3} resolution={512} color="#000" />
    </group>
  );
}

export function Perangkat3D({
  kemajuan,
  aktif,
  kurangiGerak,
  cadangan,
}: {
  kemajuan: MotionValue<number>;
  /** false = render berhenti (adegan di luar layar) */
  aktif: boolean;
  kurangiGerak: boolean;
  /** tampil kalau WebGL nggak tersedia */
  cadangan: React.ReactNode;
}) {
  return (
    <Canvas
      style={{ position: "absolute", inset: 0 }}
      dpr={[1, 1.75]}
      frameloop={aktif ? "always" : "never"}
      camera={{ position: [0, 2.1 * SKALA, 7.4 * SKALA], fov: 32, near: 10, far: 50 * SKALA }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      fallback={cadangan}
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 6, 4]} intensity={1.4} />
      <pointLight position={[-3 * SKALA, 2 * SKALA, -2 * SKALA]} intensity={2.2} decay={0} color="#6ccbcf" />
      {/* lingkungan pantul dibuat dari panel cahaya, tanpa unduh HDR dari luar */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 5, -2]} scale={[10, 3, 1]} color="#dff3e2" />
        <Lightformer form="rect" intensity={2} position={[-5, 1, 1]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} color="#9db0f5" />
        <Lightformer form="rect" intensity={2} position={[5, 1, 1]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} color="#6ccbcf" />
      </Environment>
      <group scale={SKALA}>
        <Rig kemajuan={kemajuan} kurangiGerak={kurangiGerak} />
      </group>
    </Canvas>
  );
}
