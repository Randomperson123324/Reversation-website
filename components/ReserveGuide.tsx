"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { BarChart2, CheckCircle, ChevronRight, Plus, Projector, RotateCcw, Volume2 } from "lucide-react";
import { TransitionLink } from "@/components/PageTransition";

/* The "how to book" showcase on the home page. Each step has a small demo built
   from the booking form's own styles, with sample values: nothing is read or saved. */

/** `aim` is which tap the finger is heading for (-1 for no finger), `done` how many have landed. */
type Progress = { aim: number; done: number };

const START = 350;
const TRAVEL = 600; // the finger moving to its target
const SETTLE = 450; // time to see what the tap did

/** Plays a demo once when it is mostly on screen; stops if it leaves. */
function usePlayback(taps: number) {
  const card = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState<Progress>({ aim: -1, done: 0 });
  const [run, setRun] = useState(0);
  const [inView, setInView] = useState(false);
  const [still, setStill] = useState(false);
  const finished = useRef(false);

  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.6), { threshold: [0, 0.6] });
    watch.observe(card.current!);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    // Reduced motion: show the finished picture and leave it.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      setProgress({ aim: -1, done: taps });
      return;
    }
    if (!inView || finished.current) return;
    setProgress({ aim: -1, done: 0 });
    const timers: number[] = [];
    const at = (ms: number, next: Progress) => timers.push(window.setTimeout(() => setProgress(next), ms));
    let time = START;
    for (let i = 0; i < taps; i++) {
      at(time, { aim: i, done: i });
      at((time += TRAVEL), { aim: i, done: i + 1 });
      time += SETTLE;
    }
    timers.push(window.setTimeout(() => {
      finished.current = true;
      setProgress({ aim: -1, done: taps });
    }, time));
    return () => timers.forEach(clearTimeout);
  }, [inView, run, taps]);

  const replay = () => {
    finished.current = false;
    setRun((n) => n + 1);
  };

  return { card, progress, replay, still };
}

/** The round "finger": slides to the element marked `data-tap` and rings when it presses. */
function Finger({ stage, targets, aim, done }: Progress & { stage: RefObject<HTMLDivElement>; targets: string[] }) {
  const [at, setAt] = useState({ x: 260, y: 290 });
  useLayoutEffect(() => {
    const el = stage.current?.querySelector(`[data-tap="${targets[aim]}"]`);
    if (!el || !stage.current) return;
    const box = stage.current.getBoundingClientRect();
    const target = el.getBoundingClientRect();
    setAt({ x: target.left - box.left + target.width / 2, y: target.top - box.top + target.height / 2 });
  }, [aim, stage, targets]);

  return (
    <span
      className={`absolute left-0 top-0 z-10 transition-[transform,opacity] duration-500 ease-out ${aim < 0 ? "opacity-0" : "opacity-100"}`}
      style={{ transform: `translate(${at.x}px, ${at.y}px)` }}
    >
      <span className="absolute -left-3.5 -top-3.5 h-7 w-7 rounded-full border-2 border-cotton bg-[var(--color-accent-2)] opacity-80" />
      {aim >= 0 && done > aim && (
        <span key={done} className="tap-ring absolute -left-3.5 -top-3.5 h-7 w-7 rounded-full border-2 border-[color:var(--color-accent-2)]" />
      )}
    </span>
  );
}

const WEEKDAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
const SAMPLE_DAYS = Array.from({ length: 21 }, (_, i) => 6 + i);

function DateDemo({ done }: Progress) {
  const picked = done >= 1;
  return (
    <div>
      <p className="mb-3 font-display text-lg font-semibold text-ink">เลือกวันที่</p>
      <div className="mb-1 grid grid-cols-7 border-b border-rule">
        {WEEKDAYS.map((d) => <span key={d} className="py-1 text-center text-sm font-medium text-muted">{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1 pt-1">
        {SAMPLE_DAYS.map((day) => (
          <span
            key={day}
            data-tap={day === 16 ? "day" : undefined}
            className={`fig flex h-11 items-center justify-center rounded-input transition-colors ${day === 16 && picked ? "board" : "text-ink"}`}
          >
            {day}
          </span>
        ))}
      </div>
      <p className={`mt-4 text-lg font-medium text-ink transition-opacity duration-300 ${picked ? "opacity-100" : "opacity-0"}`}>พุธ 16 ธันวาคม</p>
    </div>
  );
}

const SLOTS = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00"];

function RoomDemo({ done }: Progress) {
  const open = done >= 1;
  const started = done >= 2;
  const ranged = done >= 3;
  return (
    <div>
      <p className="mb-3 font-display text-lg font-semibold text-ink">เลือกห้องและเวลา</p>
      <div data-tap="room" className="flex items-center gap-3 border-t border-rule py-3">
        <span className="room-tag room-tag--open">601</span>
        <span className="font-display text-lg font-semibold text-ink">SMC 601</span>
        <ChevronRight size={20} className={`ml-auto text-muted transition-transform duration-short ${open ? "rotate-90" : ""}`} />
      </div>
      <div className={`transition-[opacity,transform] duration-300 ${open ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"}`}>
        <p className="mb-2 text-sm font-medium text-ink-2">
          {ranged ? "09:00-12:00 น." : started ? "เริ่ม 09:00 น. แตะเวลาสิ้นสุด" : "แตะเวลาเริ่มต้น"}
        </p>
        <div className="groove grid grid-cols-4 gap-1.5 p-1.5">
          {SLOTS.map((slot, i) => {
            const inRange = ranged && i >= 1 && i <= 4;
            const pending = started && !ranged && slot === "09:00";
            return (
              <span
                key={slot}
                data-tap={slot === "09:00" ? "from" : slot === "12:00" ? "to" : undefined}
                // The hours between fill one after another.
                style={{ transitionDelay: inRange ? `${(i - 1) * 90}ms` : "0ms" }}
                className={`fig flex h-11 items-center justify-center rounded-btn text-sm transition-colors ${inRange ? "board" : pending ? "riding text-ink outline outline-2 -outline-offset-2 outline-ink" : "riding text-ink"}`}
              >
                {slot}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const GEAR = [
  { id: "bi", label: "เครื่อง BI", Icon: BarChart2, tap: 0 },
  { id: "visual", label: "ระบบภาพ", Icon: Projector, tap: 1 },
  { id: "audio", label: "ระบบเสียง", Icon: Volume2, tap: 2 },
];

function GearDemo({ done }: Progress) {
  return (
    <div>
      <p className="mb-3 font-display text-lg font-semibold text-ink">อุปกรณ์ที่ต้องการ</p>
      <div className="flex flex-col gap-3">
        {GEAR.map(({ id, label, Icon, tap }) => {
          const on = tap > 0 && done >= tap;
          return (
            <span key={id} data-tap={id} className={`btn min-h-[52px] justify-start px-4 ${on ? "btn-ink" : ""}`}>
              <Icon size={20} />
              <span className="flex-1 text-left">{label}</span>
              <CheckCircle size={18} className={`transition-opacity duration-300 ${on ? "opacity-100" : "opacity-0"}`} />
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Text that wipes in from the left, as if being filled. */
function Filled({ show, value, placeholder }: { show: boolean; value: string; placeholder: string }) {
  return (
    <>
      <span className={`absolute inset-x-3 truncate text-muted ${show ? "opacity-0" : "opacity-100"}`}>{placeholder}</span>
      <span
        className="truncate text-ink transition-[clip-path] duration-500 ease-out"
        style={{ clipPath: show ? "inset(0 0 0 0)" : "inset(0 100% 0 0)" }}
      >
        {value}
      </span>
    </>
  );
}

function DetailsDemo({ done }: Progress) {
  const sent = done >= 3;
  return (
    <div className="relative">
      <p className="mb-3 font-display text-lg font-semibold text-ink">รายละเอียดการจอง</p>
      <p className="mb-1 text-sm font-medium text-ink-2">สาขาวิชา</p>
      <div data-tap="dept" className="field relative mb-3 flex items-center">
        <Filled show={done >= 1} value="สาขาวิชาการพยาบาลเด็ก" placeholder="เลือกสาขาวิชา" />
      </div>
      <p className="mb-1 text-sm font-medium text-ink-2">ชื่อผู้สอน</p>
      <div data-tap="name" className="field relative mb-4 flex items-center">
        <Filled show={done >= 2} value="อาจารย์ตัวอย่าง" placeholder="กรอกชื่อ-นามสกุล ผู้สอน" />
      </div>
      <span data-tap="confirm" className={`btn btn-ink btn-lg w-full transition-transform ${sent ? "scale-[0.98]" : ""}`}>
        <CheckCircle size={18} /> ยืนยันการจอง
      </span>
      {/* The booking's stamp presses down once it is sent. */}
      <span
        className={`absolute right-0 top-0 transition-[opacity,transform] delay-200 duration-300 ${sent ? "scale-100 opacity-100" : "scale-150 opacity-0"}`}
      >
        <span className="stamp">ยืนยันแล้ว</span>
      </span>
    </div>
  );
}

const STEPS = [
  { title: "เลือกวันที่", text: "แตะวันที่ต้องการบนปฏิทิน", Demo: DateDemo, targets: ["day"] },
  { title: "เลือกห้องและเวลา", text: "เลือกห้อง แล้วแตะเวลาเริ่มและเวลาสิ้นสุด", Demo: RoomDemo, targets: ["room", "from", "to"] },
  { title: "เลือกอุปกรณ์", text: "เลือกได้หลายรายการ หรือข้ามไป", Demo: GearDemo, targets: ["visual", "audio"] },
  { title: "กรอกรายละเอียดและยืนยัน", text: "ใส่สาขาวิชาและชื่อผู้สอน แล้วกดยืนยัน", Demo: DetailsDemo, targets: ["dept", "name", "confirm"] },
];

function DemoCard({ step }: { step: (typeof STEPS)[number] }) {
  const { card, progress, replay, still } = usePlayback(step.targets.length);
  const stage = useRef<HTMLDivElement>(null);
  const { Demo, targets } = step;
  return (
    <div ref={card} className="stock guide-in p-4 sm:p-5">
      <div className="mb-3 flex min-h-[40px] items-center justify-between gap-3">
        <span className="tag">ตัวอย่าง</span>
        {!still && (
          <button type="button" onClick={replay} className="btn btn-quiet gap-1.5 px-2 text-sm">
            <RotateCcw size={16} aria-hidden="true" /> เล่นอีกครั้ง
          </button>
        )}
      </div>
      {/* A picture of the form, not the form: the step's text says the same in words. */}
      <div ref={stage} aria-hidden="true" className="pointer-events-none relative h-[276px] select-none">
        <Demo {...progress} />
        <Finger stage={stage} targets={targets} {...progress} />
      </div>
    </div>
  );
}

export default function ReserveGuide() {
  const [active, setActive] = useState(0);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  // On wide screens the step crossing the middle of the window drives the card beside it.
  useEffect(() => {
    const watch = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.step))),
      { rootMargin: "-50% 0px -50% 0px" },
    );
    items.current.forEach((li) => li && watch.observe(li));
    return () => watch.disconnect();
  }, []);

  return (
    <section id="reserve-guide" aria-labelledby="reserve-guide-title" className="wrap py-10 lg:py-16">
      <h2 id="reserve-guide-title">วิธีจองห้อง</h2>
      <p className="text-muted">จองได้ใน 4 ขั้นตอน</p>

      <div className="mt-4 grid grid-cols-1 gap-8 lg:mt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
        <ol>
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              ref={(el) => { items.current[i] = el; }}
              data-step={i}
              className="border-t border-rule py-6 lg:flex lg:min-h-[55vh] lg:flex-col lg:justify-center"
            >
              <div className="flex items-start gap-4">
                <span className={`fig flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-btn border-[1.5px] border-ink text-lg transition-colors ${active === i ? "board" : "text-ink max-lg:board"}`}>
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <h3>{step.title}</h3>
                  <p className="text-muted">{step.text}</p>
                </div>
              </div>
              <div className="mt-4 lg:hidden">
                <DemoCard step={step} />
              </div>
            </li>
          ))}
        </ol>

        <div className="hidden lg:block">
          <div className="sticky top-24">
            {/* A new card for each step, so its demo starts from the beginning. */}
            <DemoCard key={active} step={STEPS[active]} />
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-col items-center gap-3 text-center">
        <p className="text-sm text-muted">ต้องเข้าสู่ระบบก่อนจอง</p>
        <TransitionLink href="/reserve" label="จองห้องประชุม" icon={Plus} iconSize={20} className="btn btn-ink btn-lg" />
      </div>
    </section>
  );
}
