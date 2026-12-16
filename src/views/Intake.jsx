import { useState } from 'react';
import { FileText, Quote, ShieldAlert } from 'lucide-react';
import { usePipeline } from '../lib/api.js';
import { PageHeader, Card, LevelPill, capLabel, AiButton, AiMeta, Callout, Skeleton, Badge, cx } from '../lib/ui.jsx';

const SAMPLES = [
  { label: 'Manager note', text: 'In the assistant pilot, Priya reviewed around 300 bot transcripts and flagged 25 wrong answers on refund policy; the vendor fixed all of them. Priya also rewrote 40 macros that the team now uses, and has done an online SQL course but has not used it on our data yet. Handles our toughest escalations calmly.' },
  { label: 'Self-assessment', text: 'I want to move into collections strategy. I built a roll-rate early warning sheet for my team last quarter, which our VP now uses in the weekly review. I am comfortable negotiating settlements with customers in hardship. I have started learning Python on weekends.' },
  { label: 'Project write-up', text: 'Led the invoice automation pilot with procurement and IT. Mapped the end-to-end payables process, which became the new SOP, and built a low-code workflow that routes exceptions automatically, saving about 12 hours a week. Coordinated three vendors on SLA reviews.' },
];

export default function Intake() {
  const [text, setText] = useState(SAMPLES[0].text);
  const x = usePipeline('/ai/extract');
  return (
    <>
      <PageHeader title="Evidence intake" description="Turn manager notes, self-assessments and project write-ups into structured capability evidence. A person reviews every item before it is saved." />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card title="Source text" subtitle="Paste a note about one person. Max 4,000 characters."
          actions={<AiButton running={x.running} onClick={() => x.run({ text })}>Extract evidence</AiButton>}>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {SAMPLES.map((s) => <button key={s.label} className={cx('btn-sm', text === s.text ? 'btn-primary' : 'btn-secondary')} onClick={() => { setText(s.text); x.reset(); }}><FileText size={12} /> {s.label}</button>)}
          </div>
          <textarea className="input h-64 resize-y py-2.5 leading-relaxed" value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} />
          <div className="mt-2 flex justify-between text-[11px] text-ink-2"><span>Sent to the server only. Not stored.</span><span className="tnum">{text.length} / 4000</span></div>
        </Card>
        <Card title="Extracted evidence" subtitle="Demonstrated needs concrete work. Intent, interest or a course alone is partial.">
          {!x.result && !x.running && <div className="py-16 text-center text-sm text-ink-2">Run the extraction to see structured evidence here.</div>}
          {x.running && <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>}
          {x.error && <div className="text-sm text-critical">{x.error.message}</div>}
          {x.result && !x.running && (
            <div className="space-y-3 fade-up">
              <AiMeta meta={x.meta} />
              {x.result.items.length === 0 && <div className="text-sm text-ink-2">No capability evidence found in this text.</div>}
              {x.result.items.map((it, i) => (
                <div key={i} className="rounded-xl border border-line p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] font-semibold text-ink">{capLabel(it.capability_id)}</span>
                    <div className="flex items-center gap-1.5"><Badge>{it.source_type}</Badge><LevelPill level={it.level} /></div>
                  </div>
                  <div className="mt-2 flex gap-2 rounded-lg bg-zinc-50 px-3 py-2 text-[13px] italic text-ink"><Quote size={13} className="mt-0.5 shrink-0 text-zinc-400" />{it.quote}</div>
                  <div className="mt-2 text-xs text-ink-2">{it.reasoning}</div>
                  <div className="mt-2.5 flex gap-2"><button className="btn-secondary btn-sm">Accept</button><button className="btn-ghost btn-sm">Edit level</button><button className="btn-ghost btn-sm">Discard</button></div>
                </div>
              ))}
              <Callout tone="warn" icon={ShieldAlert} title="What this note cannot show">{x.result.cannot_conclude}</Callout>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
