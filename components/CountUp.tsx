"use client";
import { useEffect, useRef, useState } from "react";

/** Animates a number from 0 when it scrolls into view. `format` turns the value into text. */
export default function CountUp({ value, decimals = 0, prefix = "", suffix = "", signed = false }: { value: number; decimals?: number; prefix?: string; suffix?: string; signed?: boolean }) {
  const [v, setV] = useState(value);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let fallback = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      setV(0);
      fallback = window.setTimeout(() => setV(value), 1500);
      const t0 = performance.now();
      const tick = () => {
        const k = Math.max(0, Math.min(1, (performance.now() - t0) / 1100));
        setV(value * (1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); clearTimeout(fallback); };
  }, [value]);
  const sign = signed ? (value > 0 ? "+" : value < 0 ? "−" : "") : value < 0 ? "−" : "";
  return <span ref={ref}>{sign}{prefix}{Math.abs(v).toFixed(decimals)}{suffix}</span>;
}
