"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";

const COLS = 10;
const ROWS = 6;
const TOTAL_BLOCKS = COLS * ROWS;

function buildStaggerDelays(count) {
  const indices = Array.from({ length: count }, (_, i) => i);
  let seed = 42;
  for (let i = indices.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    const j = seed % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const delays = new Array(count);
  indices.forEach((blockIndex, order) => {
    delays[blockIndex] = (order / count) * 0.24;
  });
  return delays;
}

export default function PageTransition({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const [phase, setPhase] = useState("revealing");
  const pendingHrefRef = useRef(null);
  const coverTimerRef = useRef(null);
  const revealTimerRef = useRef(null);
  const isFirstMountRef = useRef(true);

  const delays = useMemo(() => buildStaggerDelays(TOTAL_BLOCKS), []);

  const clearTimers = useCallback(() => {
    if (coverTimerRef.current) {
      clearTimeout(coverTimerRef.current);
      coverTimerRef.current = null;
    }
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      setPhase("idle");
      return;
    }

    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      setPhase("revealing");
      revealTimerRef.current = setTimeout(() => {
        setPhase("idle");
      }, 520);
      return () => clearTimers();
    }

    pendingHrefRef.current = null;
    setPhase("revealing");
    revealTimerRef.current = setTimeout(() => {
      setPhase("idle");
    }, 520);

    return () => clearTimers();
  }, [pathname, prefersReducedMotion, clearTimers]);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const handleClick = (e) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const anchor = e.target instanceof Element ? e.target.closest("a") : null;
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      const target = anchor.getAttribute("target");
      if (
        !href ||
        target === "_blank" ||
        anchor.hasAttribute("download") ||
        href.startsWith("http://") ||
        href.startsWith("https://") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:")
      ) {
        return;
      }

      const [targetPath, targetHash] = href.split("#");
      const normalizedTargetPath = targetPath || pathname;
      if (normalizedTargetPath === pathname) {
        if (!targetHash) {
          e.preventDefault();
        }
        return;
      }

      e.preventDefault();
      if (pendingHrefRef.current === href) return;

      clearTimers();
      pendingHrefRef.current = href;
      setPhase("covering");

      coverTimerRef.current = setTimeout(() => {
        router.push(href);
      }, 360);
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [pathname, router, prefersReducedMotion, clearTimers]);

  const isOverlayActive = phase !== "idle";

  return (
    <>
      <motion.div
        key={pathname}
        initial={prefersReducedMotion ? false : { opacity: 0.92, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>

      {isOverlayActive && !prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[100] pointer-events-none grid grid-cols-10 grid-rows-6"
        >
          {delays.map((delay, idx) => (
            <motion.div
              key={idx}
              className="w-full h-full bg-black"
              style={{
                transformOrigin: phase === "covering" ? "bottom" : "top",
                willChange: "transform",
              }}
              initial={{ scaleY: phase === "covering" ? 0 : 1 }}
              animate={{ scaleY: phase === "covering" ? 1 : 0 }}
              transition={{
                duration: 0.28,
                delay,
                ease: [0.76, 0, 0.24, 1],
              }}
            />
          ))}

          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: phase === "covering" ? 0 : 1 }}
            animate={{ opacity: phase === "covering" ? 1 : 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
          >
            <img
              src="/white-logo.png"
              alt=""
              className="h-10 w-14 opacity-90"
            />
          </motion.div>
        </div>
      )}
    </>
  );
}
