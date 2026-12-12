"use client";

import Link from "next/link";
import { TransitionLink } from "@/components/PageTransition";
import { useRouter, usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { User } from "@supabase/supabase-js";
import { Calendar, BarChart3, CalendarRange, Plus, Menu, X, LogOut, LogIn, UserRoundCheck, ChevronDown } from "lucide-react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { useDropdownMotion } from "@/lib/dropdownMotion";

const STATS_OPTIONS = [
  { href: "/statistics?view=month", label: "สรุปรายเดือน", icon: Calendar },
  { href: "/statistics?view=year", label: "สรุปรายปี", icon: CalendarRange },
];

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [statsMobileOpen, setStatsMobileOpen] = useState(false);
  const statsRef = useRef<HTMLDivElement>(null);
  const dropdown = useDropdownMotion();
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (statsRef.current && !statsRef.current.contains(e.target as Node)) setStatsOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const navLinks = [
    { href: "/reserve", label: "จองห้อง", icon: Plus },
    { href: "/my-reservations", label: "การจองของฉัน", icon: UserRoundCheck },
    { href: "/all-reservations", label: "การจองทั้งหมด", icon: Calendar },
  ];

  const isStatsActive = pathname === "/statistics";

  return (
    // A layout root, since the bar is fixed: the links inside are measured
    // against it, not the page, so scrolling doesn't read as them moving.
    <motion.nav
      layoutRoot
      className={`fixed left-0 right-0 top-0 z-50 border-b bg-paper transition-[border-color] duration-short ${scrolled ? "border-rule-2" : "border-transparent"}`}
    >
      <div className="wrap">
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Logo */}
          <Link href="/" className="flex min-h-[44px] flex-shrink-0 items-center gap-2 no-underline">
            <Image src="/icon-logo.png" alt="SMC Logo" width={32} height={32} className="h-8 w-8 rounded-input object-cover" />
            <span className="whitespace-nowrap font-display text-xl font-semibold text-ink">SMC Booking</span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden items-center gap-1 lg:flex">
            {navLinks.map(({ href, label, icon: Icon }) => (
              <TransitionLink
                key={href}
                href={href}
                label={label}
                icon={Icon}
                iconSize={18}
                className={`nav-item ${pathname === href ? "nav-item--here" : ""}`}
              />
            ))}

            {/* สถิติการจอง: opens the month/year choices */}
            <div className="relative" ref={statsRef}>
              <button
                type="button"
                aria-expanded={statsOpen}
                onClick={() => setStatsOpen((v) => !v)}
                className={`nav-item ${isStatsActive ? "nav-item--here" : ""}`}
              >
                <BarChart3 size={18} aria-hidden="true" />
                สถิติการจอง
                <ChevronDown size={16} aria-hidden="true" className={`transition-transform duration-short ${statsOpen ? "rotate-180" : ""}`} />
              </button>

              <AnimatePresence>
                {statsOpen && (
                  <motion.div {...dropdown} className="stock absolute left-0 top-full z-50 mt-2 w-56 overflow-hidden">
                    <div className="p-1">
                      {STATS_OPTIONS.map(({ href, label, icon: Icon }) => (
                        <TransitionLink
                          key={href}
                          href={href}
                          label={label}
                          icon={Icon}
                          iconSize={18}
                          gapClassName="gap-3"
                          onClick={() => setStatsOpen(false)}
                          className="nav-item focus-visible:-outline-offset-2"
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* User actions */}
          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <>
                <div className="flex items-center gap-2" title={user.user_metadata?.full_name || user.email}>
                  {user.user_metadata?.avatar_url ? (
                    <Image src={user.user_metadata.avatar_url} alt="avatar" width={28} height={28} className="rounded-full" />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-rule-2 text-sm font-medium">
                      {(user.user_metadata?.full_name || user.email || "U")[0].toUpperCase()}
                    </span>
                  )}
                  <span className="hidden max-w-[130px] truncate text-sm font-medium text-ink xl:block">
                    {user.user_metadata?.full_name || user.email}
                  </span>
                </div>
                <button type="button" onClick={handleSignOut} className="btn btn-quiet px-2 text-sm">
                  <LogOut size={16} aria-hidden="true" />
                  ออกจากระบบ
                </button>
              </>
            ) : (
              <Link href="/auth/login" className="btn btn-ink">
                <LogIn size={16} aria-hidden="true" />
                เข้าสู่ระบบ
              </Link>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            aria-label="เมนู"
            aria-expanded={menuOpen}
            className="btn btn-quiet btn-icon lg:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div {...dropdown} className="overflow-hidden border-b border-t border-rule bg-paper lg:hidden">
            <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto">
              <div className="space-y-1 px-4 py-3">
                {navLinks.map(({ href, label, icon: Icon }) => (
                  <TransitionLink
                    key={href}
                    href={href}
                    label={label}
                    icon={Icon}
                    iconSize={18}
                    gapClassName="gap-3"
                    onClick={() => setMenuOpen(false)}
                    className={`nav-item min-h-[44px] ${pathname === href ? "nav-item--here" : ""}`}
                  />
                ))}

                <div>
                  <button
                    type="button"
                    aria-expanded={statsMobileOpen}
                    onClick={() => setStatsMobileOpen((v) => !v)}
                    className={`nav-item min-h-[44px] w-full justify-between ${isStatsActive ? "nav-item--here" : ""}`}
                  >
                    <span className="flex items-center gap-3">
                      <BarChart3 size={18} aria-hidden="true" />
                      สถิติการจอง
                    </span>
                    <ChevronDown size={16} aria-hidden="true" className={`transition-transform duration-short ${statsMobileOpen ? "rotate-180" : ""}`} />
                  </button>
                  <AnimatePresence>
                    {statsMobileOpen && (
                      <motion.div {...dropdown} className="overflow-hidden">
                        <div className="mt-1 space-y-1 pl-4">
                          {STATS_OPTIONS.map(({ href, label, icon: Icon }) => (
                            <TransitionLink
                              key={href}
                              href={href}
                              label={label}
                              icon={Icon}
                              iconSize={16}
                              gapClassName="gap-3"
                              onClick={() => { setMenuOpen(false); setStatsMobileOpen(false); }}
                              className="nav-item min-h-[44px] focus-visible:-outline-offset-2"
                            />
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="border-t border-rule pt-3">
                  {user ? (
                    <button type="button" onClick={() => { handleSignOut(); setMenuOpen(false); }} className="btn btn-lg w-full">
                      <LogOut size={18} aria-hidden="true" />
                      ออกจากระบบ
                    </button>
                  ) : (
                    <Link href="/auth/login" onClick={() => setMenuOpen(false)} className="btn btn-ink btn-lg w-full">
                      <LogIn size={18} aria-hidden="true" />
                      เข้าสู่ระบบ
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
