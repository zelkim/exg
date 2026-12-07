"use client";

import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { spring } from "@/components/motion";

// The first paint is server-rendered and should not fade in; later navigations do.
let hasNavigated = false;

export function PageTransition({ children }: { children: ReactNode }) {
  const [initial] = useState(() => (hasNavigated ? { opacity: 0, y: 8 } : false));
  useEffect(() => {
    hasNavigated = true;
  }, []);
  return (
    <motion.div initial={initial} animate={{ opacity: 1, y: 0 }} transition={spring.gentle}>
      {children}
    </motion.div>
  );
}
