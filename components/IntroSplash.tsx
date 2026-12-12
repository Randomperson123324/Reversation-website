"use client";

import { useEffect, useState } from "react";
import { BIRD_PATHS, HEART_EDGES, LETTER_PATHS, LOGO_HEIGHT, LOGO_WIDTH } from "./introLogoPaths";
import styles from "./IntroSplash.module.css";

/** Length of the whole animation, in milliseconds (matches the CSS). */
const DURATION = 2100;
/** Set on <html> by the script in app/layout.tsx when the intro should play. */
const PLAY = "data-intro-play";

export default function IntroSplash() {
  const [show, setShow] = useState(true);

  const finish = () => {
    document.documentElement.removeAttribute(PLAY);
    setShow(false);
  };

  useEffect(() => {
    if (!document.documentElement.hasAttribute(PLAY)) return setShow(false);

    // Backstop: the site must never stay covered if an animation event is missed.
    const backstop = setTimeout(finish, DURATION + 500);
    window.addEventListener("keydown", finish);
    return () => { clearTimeout(backstop); window.removeEventListener("keydown", finish); };
  }, []);

  if (!show) return null;

  return (
    <div className={styles.intro} data-intro onClick={finish} aria-hidden="true">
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
