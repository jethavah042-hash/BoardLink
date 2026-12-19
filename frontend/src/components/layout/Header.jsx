function Header() {
  return (
    <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8 lg:px-10">
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-xl bg-slate-950 text-white shadow-sm">
            <span className="text-sm font-bold tracking-tight">BL</span>
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-slate-950">BoardLink</p>
            <p className="text-xs font-medium text-slate-500">Development environment</p>
          </div>
        </div>
        <div className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:flex">
          <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
          Frontend running
        </div>
      </div>
    </header>
  );
}

export default Header;
