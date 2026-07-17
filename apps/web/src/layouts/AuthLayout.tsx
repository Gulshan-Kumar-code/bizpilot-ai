import { ReactNode } from "react";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-base-900 text-base-100">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-base-800 via-base-900 to-base-900 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-gold/10 blur-3xl" />
        <div className="font-display text-xl font-semibold tracking-tight relative">BizPilot AI</div>
        <div className="relative">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-gold animate-pulse" />
            <span className="text-xs uppercase tracking-wide text-gold-400">Your AI employee is ready</span>
          </div>
          <h1 className="font-display text-4xl font-semibold leading-tight mb-4">
            Run your business.<br />Let the AI handle the rest.
          </h1>
          <p className="text-base-400 max-w-md">
            Orders, inventory, invoices, and insights — handled automatically,
            so you can focus on your customers instead of spreadsheets.
          </p>
        </div>
        <div className="text-sm text-base-500 relative">© {new Date().getFullYear()} BizPilot AI</div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
