"use client";

import { useEffect, useRef, useState } from "react";

// Animasi di dalamnya ditahan sampai bagian ini masuk layar (sekali saja).
export function SaatTerlihat({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [terlihat, setTerlihat] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setTerlihat(true);
          obs.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} className={`tunggu-terlihat ${terlihat ? "terlihat" : ""} ${className}`}>
      {children}
    </div>
  );
}
