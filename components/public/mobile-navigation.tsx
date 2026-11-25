
"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowRight } from "lucide-react";

export function MobileNavigation() {
  const [isOpen, setIsOpen] = useState(false);

  const closeMenu = () => setIsOpen(false);

  return (
    <div className="lg:hidden">
      <div className="flex items-center justify-end px-5 pb-3">
        <button
          type="button"
          aria-label={isOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="rounded-lg border border-slate-200 p-2 text-slate-700 transition hover:bg-slate-100"
        >
          {isOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {isOpen && (
        <nav className="border-t border-slate-200 bg-white px-5 py-5">
          <div className="flex flex-col gap-5 text-sm font-medium text-slate-700">
            <Link href="#about" onClick={closeMenu}>
              About
            </Link>

            <Link href="#departments" onClick={closeMenu}>
              Departments
            </Link>

            <Link href="#activities" onClick={closeMenu}>
              Activities
            </Link>

            <Link href="#join" onClick={closeMenu}>
              Join CTGC
            </Link>

            <Link href="/login" onClick={closeMenu}>
              Member login
            </Link>

            <Link
              href="#join"
              onClick={closeMenu}
              className="inline-flex items-center justify-center rounded-lg bg-[#102849] px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-900"
            >
              Get involved <ArrowRight className="ml-2" size={16} />
            </Link>
          </div>
        </nav>
      )}
    </div>
  );
}
