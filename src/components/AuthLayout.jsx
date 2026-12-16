import React from "react";
import { Coins } from "lucide-react";

export default function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand-cream px-4">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-emerald/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-20 h-72 w-72 rounded-full bg-brand-soft/60 blur-3xl" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="relative flex h-14 w-14 items-center justify-center rounded-[18px] bg-gradient-to-br from-brand-deep via-brand-deep to-[#245444] text-white shadow-[0_14px_28px_-12px_rgba(23,63,53,0.7)] ring-1 ring-white/15">
            <Coins className="h-7 w-7" strokeWidth={1.7} />
          </div>
          <p className="mt-4 font-heading text-[22px] font-semibold tracking-tight text-brand-ink">Скарбничка</p>
          <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-brand-mid">твій фінансовий простір</p>
        </div>
        <div className="rounded-[24px] border border-white/60 bg-white/80 p-7 shadow-[0_24px_60px_-28px_rgba(23,63,53,0.4)] backdrop-blur-2xl sm:p-8">
          {title && (
            <div className="mb-6 flex items-center gap-3">
              {Icon ? (
                <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-brand-emerald/12 text-brand-emerald">
                  <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                </span>
              ) : null}
              <div>
                <h1 className="font-heading text-[20px] font-semibold tracking-tight text-brand-ink">{title}</h1>
                {subtitle && <p className="mt-0.5 text-[13px] text-brand-mid">{subtitle}</p>}
              </div>
            </div>
          )}
          {children}
        </div>
        {footer && (
          <p className="mt-6 text-center text-[13px] text-brand-mid">{footer}</p>
        )}
      </div>
    </div>
  );
}