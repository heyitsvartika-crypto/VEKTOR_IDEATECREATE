import { clsx } from 'clsx';
import * as RTooltip from '@radix-ui/react-tooltip';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle, CheckCircle2, CircleDashed, Circle, Cpu, Sparkles, X, Info, CloudOff, Loader2 } from 'lucide-react';
import { CAP_BY_ID } from '../../shared/capabilities.js';

export const cx = clsx;
export const capLabel = (id) => CAP_BY_ID[id]?.label ?? id;

export function PageHeader({ eyebrow, title, description, actions, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 [overflow-wrap:anywhere]">
      <div className="min-w-0">
        {eyebrow && <div className="label mb-1.5">{eyebrow}</div>}
        <h1 className="text-[22px] font-semibold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm text-ink-2">{description}</p>}
        {children}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, subtitle, actions, children, className, pad = true, footer }) {
  return (
    <section className={cx('card', className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold text-ink">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-ink-2">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cx(pad && 'card-pad')}>{children}</div>
      {footer && <footer className="border-t border-line px-5 py-3 text-xs text-ink-2">{footer}</footer>}
    </section>
  );
}

export function Stat({ label, value, hint, icon: Icon, tone }) {
  return (
    <div className="card card-pad">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-ink-2">{label}</span>
        {Icon && <span className={cx('grid size-7 place-items-center rounded-lg', tone === 'warn' ? 'bg-amber-50 text-amber-700' : 'bg-brand-50 text-brand-600')}><Icon size={15} /></span>}
      </div>
      <div className="mt-2 text-[28px] font-semibold leading-none tracking-tight text-ink">{value}</div>
      {hint && <div className="mt-2 text-xs text-ink-2">{hint}</div>}
    </div>
  );
}

const BADGE = {
  neutral: 'bg-zinc-100 text-zinc-700 ring-zinc-200',
  brand: 'bg-brand-50 text-brand-700 ring-brand-200',
  good: 'bg-emerald-50 text-good-ink ring-emerald-200',
  warn: 'bg-amber-50 text-amber-800 ring-amber-200',
  serious: 'bg-orange-50 text-orange-800 ring-orange-200',
  critical: 'bg-red-50 text-red-700 ring-red-200',
  blue: 'bg-sky-50 text-sky-800 ring-sky-200',
};
export function Badge({ tone = 'neutral', children, icon: Icon, className }) {
  return (
    <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset', BADGE[tone], className)}>
      {Icon && <Icon size={11} strokeWidth={2.4} />}
      {children}
    </span>
  );
}

// Evidence level: an ordinal, so one hue light -> dark, plus an icon and a word (never colour alone).
export const LEVEL = {
  demonstrated: { label: 'Demonstrated', icon: CheckCircle2, cls: 'bg-seq-550 text-white ring-seq-550' },
  partial: { label: 'Partial', icon: CircleDashed, cls: 'bg-[#dbeafe] text-[#0f4a96] ring-[#b6d5f8]' },
  none: { label: 'No evidence', icon: Circle, cls: 'bg-white text-zinc-400 ring-zinc-200' },
};
export function LevelPill({ level, compact }) {
  const l = LEVEL[level] ?? LEVEL.none;
  const Icon = l.icon;
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-md text-[11px] font-medium ring-1 ring-inset', compact ? 'size-6 justify-center' : 'px-1.5 py-0.5', l.cls)} aria-label={l.label}>
      <Icon size={compact ? 12 : 11} strokeWidth={2.4} />
      {!compact && l.label}
    </span>
  );
}

export const INTEREST = {
  interested: { label: 'Interested', tone: 'good' },
  open: { label: 'Open', tone: 'blue' },
  'not asked': { label: 'Not asked', tone: 'neutral' },
  'not interested': { label: 'Not interested', tone: 'serious' },
};
export const MANAGER = {
  supportive: { label: 'Will release', tone: 'good' },
  conflicted: { label: 'Conflicted', tone: 'warn' },
  'not asked': { label: 'Not asked', tone: 'neutral' },
};

export function Tip({ content, children, side = 'top' }) {
  return (
    <RTooltip.Root delayDuration={150}>
      <RTooltip.Trigger asChild>{children}</RTooltip.Trigger>
      <RTooltip.Portal>
        <RTooltip.Content side={side} sideOffset={6} className="z-50 max-w-xs rounded-lg bg-zinc-900 px-2.5 py-1.5 text-xs leading-relaxed text-white shadow-lg">
          {content}
          <RTooltip.Arrow className="fill-zinc-900" />
        </RTooltip.Content>
      </RTooltip.Portal>
    </RTooltip.Root>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-5 flex gap-1 overflow-x-auto border-b border-line" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={cx('-mb-px flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors',
            value === t.id ? 'border-brand-600 text-ink' : 'border-transparent text-ink-2 hover:text-ink')}>
          {t.icon && <t.icon size={15} />}
          {t.label}
          {t.count != null && <span className="rounded bg-zinc-100 px-1.5 text-[11px] text-ink-2 tnum">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cx('shimmer rounded-lg', className)} />;
}
export function PageSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-72" />
      <div className="grid grid-cols-4 gap-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      <Skeleton className="h-72" />
    </div>
  );
}
export function ErrorState({ error, onRetry }) {
  return (
    <div className="card card-pad flex items-center gap-3 text-sm">
      <AlertTriangle className="text-critical" size={18} />
      <span className="flex-1">{error?.message ?? 'Something went wrong.'} Is the API server running?</span>
      {onRetry && <button className="btn-secondary btn-sm" onClick={onRetry}>Retry</button>}
    </div>
  );
}
export function Empty({ icon: Icon = Info, title, children }) {
  return (
    <div className="grid place-items-center rounded-xl border border-dashed border-line bg-white/60 px-6 py-10 text-center">
      <Icon className="mb-2 text-zinc-400" size={22} />
      <div className="text-sm font-medium text-ink">{title}</div>
      {children && <div className="mt-1 max-w-md text-xs text-ink-2">{children}</div>}
    </div>
  );
}

/** Shows how an AI result was produced: live model or offline fallback, latency and tokens. */
export function AiMeta({ meta }) {
  if (!meta) return null;
  const live = meta.mode === 'live';
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-2">
      <Badge tone={live ? 'brand' : 'neutral'} icon={live ? Sparkles : CloudOff}>{live ? `Live · ${meta.provider}` : 'Offline pipeline'}</Badge>
      {live && <span className="inline-flex items-center gap-1"><Cpu size={11} />{meta.model}</span>}
      <span className="tnum">{(meta.latencyMs / 1000).toFixed(1)}s</span>
      {live && <span className="tnum">{meta.inputTokens.toLocaleString()} in / {meta.outputTokens.toLocaleString()} out tokens</span>}
      {meta.fallbacks?.length > 0 && <span className="text-ink-2">after {meta.fallbacks.length} fallback{meta.fallbacks.length > 1 ? 's' : ''}</span>}
      {meta.warning && <span className="text-amber-700">{meta.warning}</span>}
    </div>
  );
}

export function AiButton({ running, children, onClick, className, variant = 'primary' }) {
  return (
    <button className={cx(variant === 'primary' ? 'btn-primary' : 'btn-secondary', className)} onClick={onClick} disabled={running}>
      {running ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
      {running ? 'Running…' : children}
    </button>
  );
}

export function Drawer({ open, onOpenChange, title, description, children, width = 'max-w-xl' }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-zinc-900/25" />
        <Dialog.Content className={cx('fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-line bg-white shadow-2xl fade-up', width)}>
          <header className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
            <div>
              <Dialog.Title className="text-base font-semibold text-ink">{title}</Dialog.Title>
              {description && <Dialog.Description className="mt-0.5 text-xs text-ink-2">{description}</Dialog.Description>}
            </div>
            <Dialog.Close className="btn-ghost btn-sm" aria-label="Close"><X size={16} /></Dialog.Close>
          </header>
          <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Avatar({ name, size = 'md' }) {
  const initials = name.split(' ').map((x) => x[0]).slice(0, 2).join('');
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return (
    <span className={cx('inline-grid shrink-0 place-items-center rounded-full font-semibold text-white', size === 'lg' ? 'size-14 text-lg' : size === 'sm' ? 'size-6 text-[10px]' : 'size-8 text-xs')}
      style={{ background: `oklch(0.55 0.09 ${h})` }} aria-hidden>
      {initials}
    </span>
  );
}

export function Progress({ value, max = 100, tone = 'brand' }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
      <div className={cx('h-full rounded-full', tone === 'brand' ? 'bg-brand-500' : tone === 'good' ? 'bg-good' : 'bg-warn')} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Callout({ tone = 'info', title, children, icon }) {
  const map = {
    info: ['border-brand-200 bg-brand-50/60', Info, 'text-brand-600'],
    warn: ['border-amber-200 bg-amber-50/70', AlertTriangle, 'text-amber-600'],
    critical: ['border-red-200 bg-red-50/70', AlertTriangle, 'text-critical'],
    good: ['border-emerald-200 bg-emerald-50/70', CheckCircle2, 'text-good'],
  };
  const [cls, DefIcon, ic] = map[tone];
  const Icon = icon ?? DefIcon;
  return (
    <div className={cx('flex gap-3 rounded-xl border px-4 py-3 text-sm', cls)}>
      <Icon size={17} className={cx('mt-0.5 shrink-0', ic)} />
      <div className="min-w-0">
        {title && <div className="font-medium text-ink">{title}</div>}
        <div className="text-ink-2 [&_b]:text-ink">{children}</div>
      </div>
    </div>
  );
}
