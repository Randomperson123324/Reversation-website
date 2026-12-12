"use client";

import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import type { LucideIcon } from "lucide-react";

// `id` is null for transitions with no clicked icon+label to morph from (e.g. a
// calendar double-click) — those just fade/pop in centered instead of flying in.
// `rect` is where the clicked link's icon+label sat on screen; the loading label
// flies in from there. `from` is the page the transition started on, to tell
// when the route has changed.
type Pending = { id: string | null; href: string; label: string; icon: LucideIcon; rect?: DOMRect; from?: string } | null;

const PageTransitionContext = createContext<{
  pendingId: string | null;
  isTransitioning: boolean;
  beginTransition: (p: NonNullable<Pending>) => void;
}>({ pendingId: null, isTransitioning: false, beginTransition: () => {} });

// For triggering the loading screen from non-link interactions (e.g. double-clicking
// a calendar day) — call beginTransition({ id: null, href, label, icon }) then navigate.
export function usePageTransition() {
  return useContext(PageTransitionContext);
}

const DISMISS_MS = 300;
const FLY_MS = 550;

export function PageTransitionProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<Pending>(null);
  const [dismissing, setDismissing] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const pathname = usePathname();

  const beginTransition = (p: NonNullable<Pending>) => {
    setPending({ ...p, from: window.location.pathname });
    setDismissing(false);
    setStartedAt(Date.now());
    // Next's own scroll-to-top on navigation is disabled on these links
    // (TransitionLink passes scroll={false}) so the page doesn't jump under the
    // flying label. We reset scroll ourselves instead, delayed until the white
    // overlay is opaque enough to hide it.
    setTimeout(() => window.scrollTo(0, 0), 200);
  };

  // Phase 1: decide when to START dismissing — once the destination route has
  // mounted, with a minimum visible duration (so fast/cached navigations
  // don't flash) and a hard safety timeout (so a redirect landing elsewhere,
  // or the user hitting Back mid-transition, can never leave it stuck white).
  useEffect(() => {
    if (!pending || dismissing) return;
    const targetPath = pending.href.split("?")[0];
    const startDismiss = () => setDismissing(true);
    const hardTimeout = setTimeout(startDismiss, 4000);
    // Any new page counts as arrival, so a redirect (e.g. to the login page)
    // doesn't leave the overlay up until the hard timeout.
    if (pathname === targetPath || pathname !== pending.from) {
      const minVisibleMs = 550;
      const remaining = Math.max(150, minVisibleMs - (Date.now() - (startedAt ?? 0)));
      const t = setTimeout(startDismiss, remaining);
      return () => { clearTimeout(t); clearTimeout(hardTimeout); };
    }
    return () => clearTimeout(hardTimeout);
  }, [pathname, pending, dismissing, startedAt]);

  // Phase 2: once dismissing, the overlay plays a plain fade-out. After that
  // fade finishes, actually unmount it.
  useEffect(() => {
    if (!dismissing) return;
    const t = setTimeout(() => { setPending(null); setDismissing(false); }, DISMISS_MS);
    return () => clearTimeout(t);
  }, [dismissing]);

  // The source nav link should start fading back in the moment dismissal
  // begins, in sync with the overlay's fade-out.
  const pendingId = pending && !dismissing ? pending.id : null;
  // Separate from pendingId (which can itself be null for a no-morph transition) —
  // this just answers "is a transition currently in flight", for blocking new clicks.
  const isTransitioning = pending !== null && !dismissing;

  return (
    <MotionConfig reducedMotion="user">
    <PageTransitionContext.Provider value={{ pendingId, isTransitioning, beginTransition }}>
      {children}

      {/* Always mounted (not AnimatePresence-gated) so it can fade both in and out
          without unmount-timing gaps. House easing curve used across the app. */}
      <motion.div
        className="fixed inset-0 z-[100] bg-paper pointer-events-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: pending && !dismissing ? 1 : 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      />

      <AnimatePresence>
        {pending && (
          <div className="fixed inset-0 z-[101] flex flex-col items-center justify-center gap-4 pointer-events-none">
            <FlyIn key={pending.id ?? pending.href} from={pending.rect}>
              <motion.div
                initial={pending.rect ? undefined : { opacity: 0, scale: 0.85 }}
                animate={dismissing ? { opacity: 0, scale: 0.85 } : { opacity: 1, scale: 1 }}
                transition={dismissing ? { duration: DISMISS_MS / 1000 } : { duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center gap-4 font-display font-semibold text-ink"
              >
                <pending.icon size={56} />
                <span className="text-2xl sm:text-3xl">{pending.label}</span>
              </motion.div>
            </FlyIn>
            {/* Loading spinner — kept outside the flying div so it doesn't get
                stretched by its scaling; fades in once the flight has mostly
                settled. Same spinner style used elsewhere in the app
                (e.g. app/reserve/page.tsx's auth-loading state). */}
            <motion.div
              animate={{ opacity: dismissing ? 0 : 1 }}
              transition={{ duration: 0.2, delay: dismissing ? 0 : 0.25 }}
              className="spinner"
            />
          </div>
        )}
      </AnimatePresence>
    </PageTransitionContext.Provider>
    </MotionConfig>
  );
}

// Flies its content from the clicked link's spot to where it is laid out
// (or just shows it, with no spot to fly from). Measured before paint, so the
// label never shows at the centre first. It replaces a shared layoutId, which
// also made a link fly back into place when its page came back.
function FlyIn({ from, children }: { from?: DOMRect; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = el.getBoundingClientRect();
    const x = from.left + from.width / 2 - (to.left + to.width / 2);
    const y = from.top + from.height / 2 - (to.top + to.height / 2);
    const scale = to.width ? from.width / to.width : 1;
    // A Web Animation shows its first frame before the next paint, so the
    // label starts on the link rather than flashing at the centre first.
    const flight = el.animate(
      [{ transform: `translate(${x}px, ${y}px) scale(${scale})` }, { transform: "none" }],
      { duration: FLY_MS, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );
    return () => flight.cancel();
  }, [from]);
  return <div ref={ref}>{children}</div>;
}

interface TransitionLinkProps {
  href: string;
  label: string;
  icon: LucideIcon;
  iconSize: number;
  className: string;
  gapClassName?: string;
  iconClassName?: string;
  onClick?: () => void;
}

export function TransitionLink({
  href, label, icon: Icon, iconSize, className, gapClassName = "gap-2", iconClassName, onClick,
}: TransitionLinkProps) {
  const id = useId();
  const content = useRef<HTMLSpanElement>(null);
  const { pendingId, isTransitioning, beginTransition } = useContext(PageTransitionContext);
  const flying = pendingId === id;

  const handleClick = () => {
    onClick?.();
    if (isTransitioning) return; // ignore clicks while a transition is already in flight
    beginTransition({ id, href, label, icon: Icon, rect: content.current?.getBoundingClientRect() });
  };

  return (
    <Link href={href} onClick={handleClick} scroll={false} className={className}>
      {/* Opacity is animated (not a snapped className toggle) so reappearing
          here doesn't pop in instantly while the overlay is still fading out
          — that overlap was reading as a flicker. */}
      <motion.span
        ref={content}
        // Leaves at once as its copy flies off; fades back in afterwards.
        animate={{ opacity: flying ? 0 : 1 }}
        transition={{ duration: flying ? 0 : 0.3 }}
        className={`inline-flex items-center ${gapClassName}`}
      >
        <Icon size={iconSize} className={iconClassName} />
        {label}
      </motion.span>
    </Link>
  );
}
