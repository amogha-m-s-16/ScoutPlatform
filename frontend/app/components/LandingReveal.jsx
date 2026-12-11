"use client";

import React, { useEffect, useState } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
});

export default function LandingReveal({ children }) {
  const prefersReducedMotion = useReducedMotion();
  const [showPreloader, setShowPreloader] = useState(true);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) {
      setShowPreloader(false);
      return;
    }

    const alreadySeen = sessionStorage.getItem("rural_scout_intro_seen");
    if (alreadySeen) {
      setShowPreloader(false);
      return;
    }

    const duration = 1150; // ms
    const start = performance.now();
    let rafId = null;

    const tick = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);

      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * 100));

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        sessionStorage.setItem("rural_scout_intro_seen", "1");
        setTimeout(() => {
          setShowPreloader(false);
        }, 160);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  return (
    <>
      <AnimatePresence>
        {showPreloader && !prefersReducedMotion && (
          <motion.div
            key="landing-preloader"
            initial={{ y: "0%" }}
            exit={{
              y: "-100%",
              transition: { duration: 0.75, ease: [0.76, 0, 0.24, 1] },
            }}
            className={`${jakarta.className} fixed inset-0 z-[110] bg-black text-white flex flex-col justify-between p-8 md:p-14`}
          >

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src="/white-logo.png"
                  alt="Rural Scout"
                  className="h-8 w-11 object-contain"
                />
                <span className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
                  Rural Scout
                </span>
              </div>
              <span className="text-xs font-medium text-neutral-500 uppercase tracking-widest">
                Grassroots Talent
              </span>
            </div>

            <div className="max-w-xl">
              <div className="overflow-hidden">
                <motion.p
                  initial={{ y: "100%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="text-xl sm:text-2xl md:text-3xl font-semibold text-neutral-300 leading-snug"
                >
                  Every village has an athlete waiting to be seen.
                </motion.p>
              </div>
            </div>

            <div>
              <div className="flex items-end justify-between mb-4">
                <span className="text-xs uppercase tracking-widest text-neutral-500">
                  Loading Experience
                </span>
                <span className="text-5xl sm:text-6xl md:text-7xl font-bold tabular-nums tracking-tight leading-none">
                  {String(count).padStart(2, "0")}
                  <span className="text-neutral-500 text-2xl sm:text-3xl ml-1">%</span>
                </span>
              </div>

              <div className="h-[2px] w-full bg-white/15 overflow-hidden rounded-full">
                <div
                  className="h-full bg-white transition-none"
                  style={{ width: `${count}%` }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {children}
    </>
  );
}
