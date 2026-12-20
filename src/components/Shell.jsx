import { Component, createContext, useContext, useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Bot, LayoutDashboard, Workflow, Users, Scale, TrendingUp, FileSearch, Activity, Presentation, Search,
  ChevronsUpDown, Check, Sparkles, CloudOff, Building2, UserRound, Briefcase, ShieldCheck, Bell, Database, Menu,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { TourPanel, TourButton, TourNudge, useTour } from './Tour.jsx';
import { cx, Badge, Tip } from '../lib/ui.jsx';

const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

const PERSONAS = [
  { id: 'hr', label: 'HR leader', sub: 'Full workforce view', icon: Briefcase, home: '/' },
  { id: 'manager', label: 'Line manager', sub: 'My team and release requests', icon: Users, home: '/manager' },
  { id: 'employee', label: 'Employee', sub: 'My evidence and opportunities', icon: UserRound, home: '/me' },
];

const NAV = {
  hr: [
    { section: 'Workforce' },
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/transformations', label: 'Transformations', icon: Workflow },
    { to: '/people', label: 'People', icon: Users },
    { to: '/decisions', label: 'Decisions', icon: Scale },
    { section: 'Intelligence' },
    { to: '/agents', label: 'Agent workflow', icon: Bot, tag: 'New' },
    { to: '/forecast', label: 'Forecast', icon: TrendingUp, tag: 'Preview' },
    { to: '/intake', label: 'Evidence intake', icon: FileSearch },
    { to: '/pipeline', label: 'AI pipeline', icon: Activity },
  ],
  manager: [
    { section: 'Manager' },
    { to: '/manager', label: 'My team', icon: Users, end: true },
  ],
  employee: [
    { section: 'Employee' },
    { to: '/me', label: 'My profile', icon: UserRound, end: true },
  ],
};

export function AppProvider({ children }) {
  const [persona, setPersona] = useState(() => localStorage.getItem('vk-persona') ?? 'hr');
  const [health, setHealth] = useState(null);
  const [personas, setPersonas] = useState(null);
  const [org, setOrg] = useState(null);
  useEffect(() => {
    api('/health').then(setHealth).catch(() => setHealth({ ok: false, live: false }));
    api('/personas').then(setPersonas).catch(() => {});
    api('/org').then((o) => setOrg(o.company)).catch(() => {});
  }, []);
  useEffect(() => localStorage.setItem('vk-persona', persona), [persona]);
  return <AppCtx.Provider value={{ persona, setPersona, health, personas, org }}>{children}</AppCtx.Provider>;
}

function Logo() {
  return (
    <div className="flex items-center gap-2.5 px-2">
      <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-900 text-white shadow-sm">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><path d="M2 3l6 10 6-10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /><path d="M8 13V7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" opacity=".55" /></svg>
      </span>
      <div className="leading-tight">
        <div className="text-[15px] font-semibold tracking-tight text-ink">VEKTOR</div>
        <div className="text-[10.5px] text-ink-2">Workforce transition intelligence</div>
      </div>
    </div>
  );
}

function OrgSwitcher() {
  const { org } = useApp();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="flex w-full items-center gap-2.5 rounded-lg border border-line bg-white px-2.5 py-2 text-left hover:bg-zinc-50">
        <span className="grid size-7 place-items-center rounded-md bg-emerald-600 text-[11px] font-bold text-white">KF</span>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-[13px] font-medium text-ink">{org?.name ?? 'Kaveri Finserv'}</div>
          <div className="truncate text-[11px] text-ink-2">{org ? `${org.headcount} people · ${org.plan}` : 'Loading…'}</div>
        </div>
        <ChevronsUpDown size={14} className="text-zinc-400" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={6} className="z-50 w-60 rounded-xl border border-line bg-white p-1.5 shadow-xl">
          <div className="label px-2 pb-1 pt-1">Workspaces</div>
          <DropdownMenu.Item className="flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-zinc-100">
            <Building2 size={14} /> Kaveri Finserv <Check size={14} className="ml-auto text-brand-600" />
          </DropdownMenu.Item>
          <DropdownMenu.Item disabled className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-zinc-400 outline-none">
            <Building2 size={14} /> Add a workspace <span className="ml-auto text-[10px]">Pilot only</span>
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <div className="px-2 py-1 text-[11px] leading-relaxed text-ink-2">Fictional demo company. Every person and number here is generated.</div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function Sidebar() {
  const { persona } = useApp();
  return (
    <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-line bg-[#fbfbfc] px-3 py-4 lg:flex">
      <Logo />
      <div className="mt-5"><OrgSwitcher /></div>
      <nav className="mt-4 flex-1 space-y-0.5 overflow-y-auto">
        {NAV[persona].map((n, i) => n.section ? (
          <div key={i} className="label px-2.5 pb-1.5 pt-4 text-[10.5px]">{n.section}</div>
        ) : (
          <NavLink key={n.to} to={n.to} end={n.end}
            className={({ isActive }) => cx('group flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13.5px] font-medium transition-colors',
              isActive ? 'bg-white text-ink shadow-[0_1px_2px_rgba(16,24,40,0.06)] ring-1 ring-line' : 'text-ink-2 hover:bg-zinc-100/80 hover:text-ink')}>
            {({ isActive }) => (<>
              <n.icon size={16} className={isActive ? 'text-brand-600' : 'text-zinc-400 group-hover:text-ink-2'} />
              {n.label}
              {n.tag && <span className="ml-auto rounded bg-violet-50 px-1.5 py-px text-[10px] font-semibold text-violet-700 ring-1 ring-inset ring-violet-200">{n.tag}</span>}
            </>)}
          </NavLink>
        ))}
        {persona === 'hr' && (<>
          <div className="label px-2.5 pb-1.5 pt-4 text-[10.5px]">Company</div>
          <NavLink to="/pitch" className={({ isActive }) => cx('flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13.5px] font-medium', isActive ? 'bg-white text-ink ring-1 ring-line' : 'text-ink-2 hover:bg-zinc-100/80 hover:text-ink')}>
            <Presentation size={16} className="text-zinc-400" /> Investor pitch
          </NavLink>
        </>)}
      </nav>
      <div className="mt-3 rounded-xl border border-line bg-white p-3 text-[11.5px] leading-relaxed text-ink-2">
        <div className="mb-1 flex items-center gap-1.5 font-medium text-ink"><ShieldCheck size={13} className="text-good" /> Humans decide</div>
        VEKTOR shows evidence and trade-offs. It never scores people or moves anyone on its own.
      </div>
    </aside>
  );
}

function PersonaSwitcher() {
  const { persona, setPersona, personas } = useApp();
  const navigate = useNavigate();
  const cur = PERSONAS.find((p) => p.id === persona);
  const who = persona === 'manager' ? personas?.manager : persona === 'employee' ? personas?.employee : null;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="flex items-center gap-2 rounded-lg border border-line bg-white py-1 pl-1 pr-2.5 text-left hover:bg-zinc-50">
        <span className="grid size-7 place-items-center rounded-md bg-brand-50 text-brand-600"><cur.icon size={14} /></span>
        <div className="hidden whitespace-nowrap leading-tight md:block">
          <div className="text-[12.5px] font-medium text-ink">{who ? who.name : 'Head of HR'}</div>
          <div className="text-[10.5px] text-ink-2">Viewing as {cur.label.toLowerCase()}</div>
        </div>
        <ChevronsUpDown size={13} className="text-zinc-400" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="z-50 w-72 rounded-xl border border-line bg-white p-1.5 shadow-xl">
          <div className="label px-2 pb-1.5 pt-1">Switch view (demo)</div>
          {PERSONAS.map((p) => (
            <DropdownMenu.Item key={p.id} onSelect={() => { setPersona(p.id); navigate(p.home); }}
              className="flex cursor-default items-start gap-2.5 rounded-lg px-2 py-2 outline-none data-[highlighted]:bg-zinc-100">
              <span className="mt-0.5 grid size-7 place-items-center rounded-md bg-zinc-100 text-ink-2"><p.icon size={14} /></span>
              <div className="flex-1 leading-tight">
                <div className="text-sm font-medium text-ink">{p.label}</div>
                <div className="text-[11.5px] text-ink-2">{p.sub}</div>
              </div>
              {persona === p.id && <Check size={15} className="mt-1 text-brand-600" />}
            </DropdownMenu.Item>
          ))}
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <div className="px-2 py-1 text-[11px] leading-relaxed text-ink-2">Each person sees only what their role allows. Employees always see their own evidence.</div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function LivePill() {
  const { health } = useApp();
  if (!health) return null;
  const live = health.live;
  return (
    <Tip content={live ? `AI runs on free models, tried in order: ${health.providers.filter((p) => p.enabled).map((p) => p.label).join(' → ')}. Keys stay on the server.` : 'No AI key on the server. Pipelines return built-in offline results in the same shape. Add a free Gemini or Groq key to .env to go live.'}>
      <span className={cx('inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium ring-1 ring-inset', live ? 'bg-brand-50 text-brand-700 ring-brand-200' : 'bg-zinc-50 text-ink-2 ring-line')}>
        {live ? <><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-500 opacity-60" /><span className="relative inline-flex size-2 rounded-full bg-brand-500" /></span><Sparkles size={13} /> AI live</> : <><CloudOff size={13} /> AI offline</>}
      </span>
    </Tip>
  );
}

function MobileNav() {
  const { persona } = useApp();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="btn-secondary size-8 shrink-0 p-0 lg:hidden" aria-label="Menu"><Menu size={16} /></DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={6} className="z-50 w-60 rounded-xl border border-line bg-white p-1.5 shadow-xl">
          {[...NAV[persona], ...(persona === 'hr' ? [{ to: '/pitch', label: 'Investor pitch', icon: Presentation }] : [])].filter((n) => n.to).map((n) => (
            <DropdownMenu.Item key={n.to} asChild>
              <NavLink to={n.to} end={n.end} className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm text-ink outline-none data-[highlighted]:bg-zinc-100"><n.icon size={15} className="text-ink-2" />{n.label}</NavLink>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function Topbar() {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const { persona } = useApp();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-white/85 px-4 backdrop-blur md:px-6">
      <MobileNav />
      {persona === 'hr' ? (
        <form className="relative w-full max-w-md" onSubmit={(e) => { e.preventDefault(); navigate(`/people?q=${encodeURIComponent(q)}`); }}>
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input className="input h-8 pl-9 text-[13px]" placeholder="Search people, roles or capabilities" value={q} onChange={(e) => setQ(e.target.value)} />
        </form>
      ) : <div className="text-sm text-ink-2">Kaveri Finserv · Customer Support</div>}
      <div className="ml-auto flex items-center gap-2">
        <Tip content="Fictional company and generated people. Signals on the Forecast page are synthetic.">
          <span className="hidden h-8 items-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-50 sm:inline-flex px-2.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200"><Database size={13} /> Demo data</span>
        </Tip>
        <TourButton />
        <LivePill />
        <button className="btn-ghost size-8 p-0" aria-label="Notifications"><Bell size={16} /></button>
        <PersonaSwitcher />
      </div>
    </header>
  );
}

class PageBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="card card-pad text-sm">
        <div className="font-medium text-ink">This page hit an error.</div>
        <div className="mt-1 text-ink-2">{String(this.state.error.message ?? this.state.error)}</div>
        <button className="btn-secondary btn-sm mt-3" onClick={() => this.setState({ error: null })}>Try again</button>
      </div>
    );
  }
}

export default function Shell({ children }) {
  const { pathname } = useLocation();
  const tour = useTour();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className={cx('flex min-h-full transition-[padding] duration-300', tour.open && 'pb-[52vh] lg:pb-0 lg:pr-[400px]')}>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-6 py-7 lg:px-8" key={pathname}>
          <div className="fade-up"><PageBoundary>{children}</PageBoundary></div>
        </main>
      </div>
      <TourPanel />
      <TourNudge />
    </div>
  );
}

export { Badge };
