"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function JeevanLoader() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 950);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: "easeInOut" } }}
          onClick={() => setVisible(false)}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-forest-950 text-cream-50 cursor-pointer"
          aria-label="Loading Jeevan Restaurant"
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center text-center px-6"
          >
            <div className="relative mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-gold-500/60 bg-forest-900/90 shadow-[0_0_50px_rgba(200,160,73,0.35)]">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                className="absolute inset-1 rounded-full border border-dashed border-gold-400/50"
              />
              <span className="font-serif text-3xl font-bold text-gold-300">J</span>
            </div>
            <p className="font-marathi-display text-xl text-gold-300 tracking-wide">
              जीवन रेस्टॉरंट
            </p>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl tracking-[0.22em] text-cream-50 font-semibold">
              JEEVAN RESTAURANT
            </h2>
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.7, ease: "easeInOut" }}
              className="mt-4 h-[1.5px] w-40 origin-left bg-gradient-to-r from-transparent via-gold-400 to-transparent"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
