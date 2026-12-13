"use client";

import { useContext, useState, type ReactNode } from "react";
import { motion, useIsPresent, PresenceContext } from "framer-motion";
import { useDropdownMotion } from "@/lib/dropdownMotion";

/**
 * A panel that grows open and shrinks shut like the dropdowns. Put it inside
 * <AnimatePresence>. It clips its content only while moving, so a menu inside it
 * can still open past the edge once it is open.
 */
export default function Expand({ children }: { children: ReactNode }) {
  const motionProps = useDropdownMotion();
  const isPresent = useIsPresent();
  // `initial={false}` on the AnimatePresence means this one was open from the start.
  const openFromStart = useContext(PresenceContext)?.initial === false;
  const [isOpen, setIsOpen] = useState(openFromStart);

  return (
    <motion.div
      {...motionProps}
      // Reopening during a close reuses this panel, so clip again for every move.
      onAnimationStart={() => setIsOpen(false)}
      onAnimationComplete={() => setIsOpen(true)}
      className={isOpen && isPresent ? undefined : "overflow-hidden"}
    >
      {children}
    </motion.div>
  );
}
