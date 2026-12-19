import Footer from '../components/layout/Footer.jsx';
import Header from '../components/layout/Header.jsx';
import StatusCard from '../components/status/StatusCard.jsx';
import { useSystemStatus } from '../hooks/useSystemStatus.js';

function ApiIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 7.5h16M4 12h16M4 16.5h16" strokeLinecap="round" />
      <circle cx="7" cy="7.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="7" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="7" cy="16.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function DatabaseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <ellipse cx="12" cy="5.5" rx="7" ry="3" />
      <path d="M5 5.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6M5 11.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
    </svg>
  );
}

function DockerIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 12h16v3.5A4.5 4.5 0 0 1 15.5 20H8.5A4.5 4.5 0 0 1 4 15.5V12Z" />
      <path d="M8 12V9h3v3m2-3h3v3m-8-3V6h3v3M4 14h16" strokeLinecap="round" />
    </svg>
  );
}

function RefreshIcon({ isRefreshing }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`size-4 ${isRefreshing ? 'animate-spin' : ''}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M20 11a8 8 0 1 0-2.34 5.66M20 11V5m0 6h-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function HomePage() {
  const { health, database, isRefreshing, lastVerified, announcement, refresh } =
    useSystemStatus();

  const verifiedText = lastVerified
    ? lastVerified.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Not yet verified';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-950">
      <Header />

      <main className="flex-1">
        <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-10 lg:py-16">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-700">
              Week 1 foundation
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
              Development environment status
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
              BoardLink technical foundation overview with live API and database readiness checks.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-4 border-y border-slate-200 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={refresh}
                disabled={isRefreshing}
                aria-busy={isRefreshing}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
              >
                <RefreshIcon isRefreshing={isRefreshing} />
                {isRefreshing ? 'Checking...' : 'Refresh status'}
              </button>
              <p className="text-xs text-slate-500">
                Last successful check
                <span className="block font-semibold text-slate-700">{verifiedText}</span>
              </p>
            </div>
            <p className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
              Local environment
            </p>
          </div>

          <p className="sr-only" aria-live="polite">{announcement}</p>

          <section aria-labelledby="services-heading" className="mt-8">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Services</p>
                <h2 id="services-heading" className="mt-1 text-xl font-bold tracking-tight">Runtime overview</h2>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <StatusCard title="Frontend" status={{ state: 'healthy', label: 'Running', detail: 'React client is active in this browser' }} icon={<span className="text-sm font-bold">R</span>} />
              <StatusCard title="Backend API" status={health} icon={<ApiIcon />} />
              <StatusCard title="MongoDB" status={database} icon={<DatabaseIcon />} />
              <StatusCard
                title="Docker infrastructure"
                status={{
                  state: 'unknown',
                  label: 'Not verified',
                  detail:
                    'Docker configuration is implemented. Runtime verification is pending due to a host environment limitation.',
                }}
                icon={<DockerIcon />}
              />
            </div>
          </section>

          <section aria-labelledby="stack-heading" className="mt-10">
            <h2 id="stack-heading" className="text-xl font-bold tracking-tight">Development stack</h2>
            <div className="mt-4 grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['Frontend', 'React 19 · Vite 8'],
                ['Styling', 'Tailwind CSS 4'],
                ['API', 'Express 5'],
                ['Database', 'MongoDB · Mongoose'],
              ].map(([label, value]) => (
                <div key={label} className="bg-white px-5 py-5">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">{label}</p>
                  <p className="mt-2 text-sm font-semibold text-slate-800">{value}</p>
                </div>
              ))}
            </div>
          </section>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default HomePage;
