"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { MousePointer2, Pointer } from "lucide-react";

/** How long the calendar is on screen before the hint fades in, how long it then stays
 *  fully in view, and how long each slow fade takes. */
const WAIT = 3000;
const STAY = 5000;
const FADE = 1400;
const SEEN = "reserve-hint-seen";

/**
 * Tells first-time visitors that double clicking a date books a room. Put it inside the
 * calendar's card, which must be `relative`. It fades in at the bottom of the card once
 * per tab, never blocks a click, and leaves at the first one.
 */
export default function DoubleClickHint() {
  const [show, setShow] = useState(false);
  const [touch, setTouch] = useState(false);
  const [tapped, setTapped] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const card = root.current?.parentElement;
    if (!card || sessionStorage.getItem(SEEN)) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let inView = false;
    let shown = false;
    const close = () => {
      if (shown) setShow(false);
    };
    // Out of the way quickly once the visitor is using the calendar.
    const dismiss = () => {
      if (shown) setTapped(true);
      close();
    };
    // The countdown runs only while the calendar can be seen: after the intro, on screen.
    const check = () => {
      if (shown) return;
      const ready = inView && !document.documentElement.hasAttribute("data-intro-play");
      if (!ready) {
        clearTimeout(timer);
        timer = undefined;
        return;
      }
      timer ??= setTimeout(() => {
        shown = true;
        sessionStorage.setItem(SEEN, "1");
        setTouch(window.matchMedia("(pointer: coarse)").matches);
        setShow(true);
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        timer = setTimeout(close, STAY + (calm ? 0 : FADE));
      }, WAIT);
    };

    const seen = new IntersectionObserver(([entry]) => { inView = entry.intersectionRatio >= 0.5; check(); }, { threshold: 0.5 });
    seen.observe(card);
    const intro = new MutationObserver(check);
    intro.observe(document.documentElement, { attributes: true, attributeFilter: ["data-intro-play"] });
    card.addEventListener("pointerdown", dismiss);

    return () => {
      clearTimeout(timer);
      seen.disconnect();
      intro.disconnect();
      card.removeEventListener("pointerdown", dismiss);
    };
  }, []);

  const Icon = touch ? Pointer : MousePointer2;
  // Where the icon's tip sits, so the rings spread from it.
  const tip = touch ? { left: 4, top: -9 } : { left: -7, top: -7 };

  return (
    // `overflow-clip`, unlike hidden, still lets the hint stick to the foot of the screen
    // while the calendar's own foot is further down, as on a phone.
    <div ref={root} role="status" className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end overflow-clip" style={{ borderRadius: "var(--radius-card)" }}>
      <AnimatePresence custom={tapped}>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: reduced ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            variants={{ leave: (quick: boolean) => ({ opacity: 0, transition: { duration: reduced ? 0 : quick ? 0.3 : FADE / 1000, ease: "easeInOut" } }) }}
            exit="leave"
            transition={{ duration: reduced ? 0 : FADE / 1000, ease: "easeInOut" }}
            className="sticky bottom-0 flex h-40 flex-none flex-col items-center justify-end gap-2 px-4 pb-4 text-center"
            style={{ backgroundImage: "linear-gradient(to top, var(--color-cotton) 55%, var(--color-clear))" }}
          >
            <span aria-hidden="true" className="relative block h-10 w-10 text-ink">
              {[0, 0.58].map((delay) => (
                <span key={delay} className="hint-ring absolute h-7 w-7 rounded-full border-2 border-ink" style={{ ...tip, animationDelay: `${delay}s` }} />
              ))}
              <Icon size={40} strokeWidth={1.75} className="hint-press relative" />
            </span>
            <p className="text-lg font-semibold text-ink">
              {touch ? "แตะสองครั้งที่วันที่" : "ดับเบิลคลิกที่วันที่"}
              <span className="inline-block">เพื่อจองห้อง</span>
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
