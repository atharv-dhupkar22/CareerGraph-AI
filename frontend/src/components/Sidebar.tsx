"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const navigation = [
  { name: "Overview", href: "/", icon: "⌂" },
  { name: "Resume Analyzer", href: "/resume", icon: "▤" },
  { name: "Job Matching", href: "/matching", icon: "⌕" },
  { name: "AI Job Finder", href: "/jobs", icon: "✦" },
  { name: "Career Paths", href: "/careers", icon: "◇" },
  { name: "Learning Roadmap", href: "/roadmap", icon: "▦" },
  { name: "Analysis History", href: "/history", icon: "◷" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <aside className="relative z-40 w-full shrink-0 bg-[#101010] text-white md:fixed md:inset-y-0 md:left-0 md:flex md:h-screen md:w-[250px] md:flex-col md:overflow-y-auto">
      <div className="flex h-[82px] shrink-0 items-center justify-between border-b border-white/[0.08] px-5">
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          className="flex min-w-0 items-center gap-3"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-lg font-black text-black shadow-lg">
            C
          </span>
          <span className="min-w-0">
            <span className="block whitespace-nowrap text-[16px] font-bold tracking-[-0.6px]">
              CareerGraph<span className="text-neutral-500">.</span>
            </span>
            <span className="mt-1 block whitespace-nowrap text-[9px] font-semibold uppercase tracking-[1.8px] text-neutral-500">
              Intelligent Career AI
            </span>
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 text-lg text-neutral-300 transition hover:bg-white/10 md:hidden"
        >
          {menuOpen ? "×" : "☰"}
        </button>
      </div>

      <div
        className={`${menuOpen ? "block" : "hidden"} px-3 pb-5 pt-7 md:flex md:flex-1 md:flex-col`}
      >
        <div className="mb-4 flex items-center justify-between px-3">
          <p className="text-[10px] font-bold uppercase tracking-[2px] text-neutral-500">
            Workspace
          </p>
          <span className="text-[9px] font-medium tracking-wider text-neutral-600">
            NAVIGATION
          </span>
        </div>

        <nav aria-label="Main navigation" className="space-y-1.5">
          {navigation.map((item, index) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`group relative flex min-h-[48px] items-center gap-3 rounded-xl px-3 transition-all duration-200 ${
                  active
                    ? "bg-white text-[#111111] shadow-[0_5px_18px_rgba(255,255,255,0.08)]"
                    : "text-neutral-400 hover:bg-white/[0.07] hover:text-white"
                }`}
              >
                {active && (
                  <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-black" />
                )}

                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[19px] ${
                    active
                      ? "bg-neutral-100 text-black"
                      : "bg-white/[0.05] text-neutral-400 group-hover:bg-white/10 group-hover:text-white"
                  }`}
                >
                  {item.icon}
                </span>

                <span className="min-w-0 flex-1 text-[12px] font-semibold">
                  {item.name}
                </span>

                <span
                  className={`text-[9px] tabular-nums ${
                    active ? "text-neutral-400" : "text-neutral-600"
                  }`}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-8 rounded-2xl border border-white/10 bg-gradient-to-br from-[#202020] to-[#151515] p-4 md:mt-auto">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-lg">
            ✦
          </div>
          <p className="text-[12px] font-semibold text-white">
            Your career. Your direction.
          </p>
          <p className="mt-2 text-[11px] leading-[1.7] text-neutral-400">
            Discover opportunities, understand your strengths and build skills
            for your next move.
          </p>
          <div className="mt-4 h-px bg-white/10" />
          <div className="mt-3 flex items-center justify-between">
            <span className="text-[9px] font-semibold uppercase tracking-[1.3px] text-neutral-500">
              CareerGraph AI
            </span>
            <span className="rounded-md bg-white/[0.07] px-2 py-1 text-[9px] text-neutral-400">
              2026
            </span>
          </div>
        </div>
      </div>

      <div className="hidden h-[48px] shrink-0 items-center gap-2 border-t border-white/[0.08] px-5 md:flex">
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        <span className="text-[9px] font-semibold uppercase tracking-[1.4px] text-neutral-500">
          AI Career Workspace
        </span>
      </div>
    </aside>
  );
}
