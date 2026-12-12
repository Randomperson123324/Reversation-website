"use client";

import { useState, useId, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import Image from "next/image";

type Mode = "login" | "register";

// ─── Defined OUTSIDE LoginContent so it never remounts on re-render ───
function InputField({
  label, value, onChange, type = "text", placeholder, icon: Icon, optional = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder: string;
  icon?: React.ElementType;
  optional?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink-2">
        {label}
        {optional && <span className="ml-2 text-muted">(ไม่บังคับ)</span>}
      </label>
      <div className="relative">
        {Icon && (
          <Icon size={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        )}
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`field ${Icon ? "!pl-10" : ""}`}
        />
      </div>
    </div>
  );
}

// ─── Main page content ───
function LoginContent() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/";
  const supabase = createClient();

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return toast.error("กรุณากรอกข้อมูลให้ครบ");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      toast.error(error.message === "Invalid login credentials" ? "อีเมลหรือรหัสผ่านไม่ถูกต้อง" : error.message);
    } else {
      toast.success("เข้าสู่ระบบสำเร็จ!");
      window.location.href = redirect;
    }
    setLoading(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !fullName) return toast.error("กรุณากรอกชื่อ อีเมล และรหัสผ่าน");
    if (password.length < 8) return toast.error("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      toast.error(error.message);
    } else {
      if (data.user) {
        await supabase.from("profiles").upsert({
          id: data.user.id,
          email,
          full_name: fullName,
        });
      }
      toast.success("ส่งอีเมลยืนยันแล้ว! กรุณาตรวจสอบกล่องจดหมายของคุณ");
      setMode("login");
    }
    setLoading(false);
  };

  const handleSubmit = mode === "login" ? handleEmailLogin : handleRegister;

  return (
    <main className="desk flex min-h-[100dvh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo */}
        <h1 className="mb-6 text-center">
          <Link href="/" className="inline-flex items-center gap-3 text-left no-underline">
            <Image src="/icon-logo.png" alt="SMC Logo" width={48} height={48} className="h-12 w-12 rounded-btn object-cover" />
            <span>
              <span className="block text-2xl text-ink">SMC Booking</span>
              <span className="block font-body text-sm font-medium text-muted">ระบบจองห้องประชุม</span>
            </span>
          </Link>
        </h1>

        <div className="stock p-6 sm:p-8">

          {/* Mode tabs */}
          <div className="groove mb-6 grid grid-cols-2 gap-1">
            {(["login", "register"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className={`min-h-[40px] rounded-btn font-medium transition-colors active:bg-paper-3 ${mode === m ? "riding text-ink" : "text-muted hover:text-ink"}`}
              >
                {m === "login" ? "เข้าสู่ระบบ" : "สมัครสมาชิก"}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">

            {mode === "register" && (
              <InputField
                label="ชื่อ-นามสกุล"
                value={fullName}
                onChange={setFullName}
                placeholder="กรอกชื่อ-นามสกุล"
              />
            )}

            <InputField
              label="อีเมล"
              value={email}
              onChange={setEmail}
              type="email"
              placeholder="your@email.com"
              icon={Mail}
            />

            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-medium text-ink-2">รหัสผ่าน</label>
              <div className="relative">
                <Lock size={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "register" ? "อย่างน้อย 8 ตัวอักษร" : "รหัสผ่าน"}
                  className="field !pl-10 !pr-12"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-0.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-input text-muted transition-colors hover:text-ink active:bg-paper-2"
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} aria-busy={loading} className="btn btn-ink btn-lg w-full">
              {loading ? (
                <>
                  <span className="spinner spinner--sm" />
                  กำลังดำเนินการ…
                </>
              ) : mode === "login" ? "เข้าสู่ระบบ" : "สมัครสมาชิก"}
            </button>
          </form>

          {mode === "register" && (
            <p className="mt-4 text-center text-sm text-muted">
              คุณจะได้รับอีเมลยืนยัน กรุณาตรวจสอบกล่องจดหมายของคุณ
            </p>
          )}
        </div>

        <p className="mt-4 text-center">
          <Link href="/" className="inline-flex min-h-[44px] items-center text-ink-2 underline hover:text-ink">
            กลับหน้าหลัก
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-[100dvh] items-center justify-center">
        <span className="spinner" />
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
