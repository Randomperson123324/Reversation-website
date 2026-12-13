"use client";

import { useEffect, useRef, useState } from "react";
import { BIRD_PATHS, HEART_EDGES, LETTER_PATHS, LOGO_HEIGHT, LOGO_WIDTH } from "./introLogoPaths";
import styles from "./IntroSplash.module.css";

/** Length of the whole animation, in milliseconds (matches the CSS). */
const DURATION = 2100;
/** Set on <html> by the script in app/layout.tsx when the intro should play. */
const PLAY = "data-intro-play";
/** A slow device is still busy when the page appears, so the animation waits
 *  until the logo has arrived and this many frames in a row come on time... */
const SMOOTH_FRAMES = 5;
const SMOOTH_GAP = 50;
/** ...or until it has waited this long. */
const MAX_WAIT = 2000;
/** Start by this point after the page was asked for, ahead of the CSS giving up at 7s. */
const LATEST_START = 6000;

export default function IntroSplash() {
  const [show, setShow] = useState(true);
  const [playing, setPlaying] = useState(false);
  const overlay = useRef<HTMLDivElement>(null);

  const finish = () => {
    document.documentElement.removeAttribute(PLAY);
    setShow(false);
  };

  useEffect(() => {
    if (!document.documentElement.hasAttribute(PLAY)) return setShow(false);

    let frame = 0;
    let backstop: ReturnType<typeof setTimeout> | undefined;
    let last = 0;
    let smooth = 0;
    const deadline = Math.min(performance.now() + MAX_WAIT, LATEST_START);
    let logoReady = false;
    const logo = new Image();
    logo.src = "/footer-logo.png";
    logo.decode().catch(() => {}).then(() => { logoReady = true; });

    const wait = (now: number) => {
      // The CSS gave up waiting and already uncovered the site: don't cover it again.
      if (overlay.current && getComputedStyle(overlay.current).visibility === "hidden") return finish();
      smooth = logoReady && now - last < SMOOTH_GAP ? smooth + 1 : 0;
      last = now;
      if (smooth < SMOOTH_FRAMES && now < deadline) {
        frame = requestAnimationFrame(wait);
        return;
      }
      setPlaying(true);
      // Backstop: the site must never stay covered if an animation event is missed.
      backstop = setTimeout(finish, DURATION + 500);
    };
    frame = requestAnimationFrame(wait);

    window.addEventListener("keydown", finish);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(backstop);
      window.removeEventListener("keydown", finish);
    };
  }, []);

  if (!show) return null;

  return (
    <div ref={overlay} className={styles.intro} data-intro data-play={playing || undefined} onClick={finish} aria-hidden="true">
      <div className={`desk ${styles.back}`} onAnimationEnd={finish} />
      <div className={styles.stage}>
        <svg className={styles.logo} viewBox={`0 0 ${LOGO_WIDTH} ${LOGO_HEIGHT}`}>
          <g className={styles.lines}>
            {BIRD_PATHS.map((d, i) => (
              <path key={`b${i}`} d={d} pathLength={1} className={styles.outline} />
            ))}
            {LETTER_PATHS.map((d, i) => (
              <path key={`t${i}`} d={d} pathLength={1} className={styles.outline} />
            ))}
            {HEART_EDGES.map((d, i) => (
              <path key={`h${i}`} d={d} pathLength={1} className={styles.edge} />
            ))}
          </g>
          {/* The real logo takes over from the outline, so the colours are exact. */}
          <image href="/footer-logo.png" width={LOGO_WIDTH} height={LOGO_HEIGHT} className={styles.fill} />
        </svg>
      </div>
    </div>
  );
}
