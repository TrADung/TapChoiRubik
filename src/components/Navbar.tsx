"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "./ThemeProvider";
import { BrandLogo } from "@/components/common/BrandLogo";

const NAV_ITEMS = [
  { href: "/", label: "Học Rubik", icon: "fa-solid fa-layer-group" },
  { href: "/ky-hieu", label: "Ký hiệu 3D", icon: "fa-solid fa-cube" },
  { href: "/tu-ve", label: "Tự vẽ & Giải", icon: "fa-solid fa-paintbrush" },
  { href: "/bam-gio", label: "Bấm giờ", icon: "fa-solid fa-stopwatch" },
  { href: "/quet-camera", label: "Quét Camera", icon: "fa-solid fa-camera" },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme, mounted } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-[var(--text-primary)] transition-opacity hover:opacity-80"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs">
            <BrandLogo size={28}/>
          </span>
          <span className="text-base font-bold tracking-tight">
             Tập Chơi <span className="text-emerald-500">Rubik</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-all ${
                  active
                    ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                }`}
              >
                <i className={`${item.icon} text-xs`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Chuyển đổi giao diện Sáng / Tối"
            className="flex h-9 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
          >
            {mounted ? (
              <>
                <i
                  className={
                    theme === "dark"
                      ? "fa-solid fa-sun text-amber-400"
                      : "fa-solid fa-moon text-indigo-500"
                  }
                />
                <span className="hidden sm:inline">
                  {theme === "dark" ? "Sáng" : "Tối"}
                </span>
              </>
            ) : (
              <i className="fa-solid fa-circle-half-stroke" />
            )}
          </button>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Mở menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] md:hidden"
          >
            <i
              className={
                mobileOpen ? "fa-solid fa-xmark" : "fa-solid fa-bars"
              }
            />
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <i className={`${item.icon} w-4 text-center`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
