import { useReducedMotion } from "framer-motion";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * The dropdown animation carried over from the old site: the panel grows from nothing to its
 * own height, then shrinks back. Spread on a motion element that has overflow-hidden.
 */
export function useDropdownMotion() {
  const reduced = useReducedMotion();
  return {
    initial: { height: 0 },
    animate: { height: "auto" },
    exit: { height: 0 },
    transition: { duration: reduced ? 0 : 0.25, ease: EASE },
  };
}
