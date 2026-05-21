import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import { useVocaAuth } from '@/context/AuthContext';
import Layout from '../components/vocalink/Layout';
import PageHeader from '@/components/vocalink/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FileText, Printer, BarChart2 } from 'lucide-react';
import IOSSelect from '@/components/vocalink/IOSSelect';
import BrandMark from '@/components/vocalink/BrandMark';

export default function VocaReports() {
  const { profile } = useVocaAuth();
  const [participants, setParticipants] = useState([]);
  const [selectedPart, setSelectedPart] = useState('');
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setMonth(d.getMonth() - 1); return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);
  const [generating, setGenerating] = useState(false);
  const [report, setReport] = useState(null);

  useEffect(() => {
    supabase.from('profiles').select('*').eq('user_type', 'participant')
      .then(({ data }) => { setParticipants(data || []); if (data?.length) setSelectedPart(data[0].id); });
  }, []);

  async function generateReport() {
    if (!selectedPart) return;
    setGenerating(true);

    const participant = participants.find(p => p.id === selectedPart);
    const [{ data: comms }, { data: routines }, { data: boards }] = await Promise.all([
      supabase.from('communication_logs').select('*').eq('user_id', selectedPart).gte('created_at', dateFrom).lte('created_at', dateTo + 'T23:59:59'),
      supabase.from('routines').select('*').eq('user_id', selectedPart),
      supabase.from('boards').select('*, cells(*)').eq('user_id', selectedPart),
    ]);

    const wordFreq = {};
    (comms || []).forEach(l => {
      (l.content || '').split(/\s+/).filter(w => w.length > 2).forEach(w => {
        wordFreq[w.toLowerCase()] = (wordFreq[w.toLowerCase()] || 0) + 1;
      });
    });
    const topWords = Object.entries(wordFreq).sort((a, b) => b[1] - a[1]).slice(0, 10);

    setReport({
      participant,
      dateFrom,
      dateTo,
      commsCount: (comms || []).length,
      routinesCount: (routines || []).length,
      activeRoutines: (routines || []).filter(r => r.is_active).length,
      boardsCount: (boards || []).length,
      totalCells: (boards || []).reduce((sum, b) => sum + (b.cells?.length || 0), 0),
      topWords,
      comms: comms || [],
      routines: routines || [],
      boards: boards || [],
      generatedBy: profile?.full_name || 'Support Worker',
      generatedAt: new Date().toISOString(),
    });
    setGenerating(false);
  }

  function printReport() {
    window.print();
  }

  return (
    <Layout>
      <div className="page-pad max-w-5xl mx-auto animate-fade-in">
        <PageHeader
          icon={FileText}
          title="Reports"
          subtitle="Generate professional NDIS progress reports and plan review documentation"
        />

        {/* Builder */}
        <div className="card-cl p-5 mb-5">
          <h2 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em] mb-3">Report Configuration</h2>
          <div className="grid sm:grid-cols-3 gap-3 mb-4">
            <IOSSelect
              label="Participant"
              value={selectedPart}
              onChange={e => setSelectedPart(e.target.value)}
              options={[
                { value: '', label: 'Select participant…' },
                ...participants.map(p => ({ value: p.id, label: p.full_name || p.display_name })),
              ]}
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.08em]">From Date</label>
              <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="h-9 rounded-xl" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.08em]">To Date</label>
              <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="h-9 rounded-xl" />
            </div>
          </div>
          <Button onClick={generateReport} disabled={!selectedPart || generating} className="gap-1.5 h-9 w-full sm:w-auto" size="sm">
            <BarChart2 className="w-3.5 h-3.5" />
            {generating ? 'Generating…' : 'Generate Report'}
          </Button>
        </div>

        {/* Report output */}
        {report && (
          <div className="card-cl overflow-hidden" id="report-output">
            {/* Header */}
            <div className="bg-sidebar p-6 border-b border-sidebar-border relative overflow-hidden">
              <div className="absolute -right-12 -bottom-12 opacity-10">
                <BrandMark size={180} />
              </div>
              <div className="relative z-10 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <BrandMark size={24} />
                    <span className="text-sidebar-accent-foreground font-bold text-sm tracking-tight">VocaLink Care</span>
                    <span className="text-sidebar-foreground/50 text-[10px] font-bold uppercase tracking-wider">NDIS Portal</span>
                  </div>
                  <h2 className="text-xl font-bold text-sidebar-accent-foreground tracking-tight">Communication Progress Report</h2>
                  <p className="text-sidebar-foreground text-sm mt-1">
                    {report.participant?.full_name || report.participant?.display_name} ·{' '}
                    <span className="font-mono">
                      {new Date(report.dateFrom).toLocaleDateString('en-AU')} – {new Date(report.dateTo).toLocaleDateString('en-AU')}
                    </span>
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={printReport}
                  className="gap-1.5 h-8 print:hidden border-sidebar-border text-sidebar-accent-foreground hover:bg-sidebar-accent"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </Button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Disclaimer */}
              <div className="callout border-warning">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">Disclaimer:</strong> This report is a support tool generated from system data and is not a clinical assessment. It should be used to supplement, not replace, professional clinical judgement. All clinical decisions should be made by qualified healthcare professionals in line with the participant's NDIS Support Plan.
                </p>
              </div>

              {/* Participant info */}
              <section>
                <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em] mb-3">Participant Information</h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {[
                    { label: 'Full Name', value: report.participant?.full_name || '—' },
                    { label: 'NDIS Number', value: report.participant?.ndis_number || '—', mono: true },
                    { label: 'Disability Type', value: report.participant?.disability_type || '—' },
                    { label: 'Communication Level', value: report.participant?.communication_level || '—' },
                    { label: 'Prepared By', value: report.generatedBy },
                    { label: 'Generated', value: new Date(report.generatedAt).toLocaleString('en-AU'), mono: true },
                  ].map(({ label, value, mono }) => (
                    <div key={label} className="bg-card-elevated border border-border rounded-md p-3">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">{label}</p>
                      <p className={`text-sm font-semibold text-foreground ${mono ? 'font-mono' : ''}`}>{value}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Summary stats */}
              <section>
                <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em] mb-3">Summary Statistics</h3>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Communications', value: report.commsCount },
                    { label: 'Active Routines', value: `${report.activeRoutines} / ${report.routinesCount}` },
                    { label: 'Communication Boards', value: report.boardsCount },
                    { label: 'Total Symbols', value: report.totalCells },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-card-elevated border border-border rounded-md p-3 text-center">
                      <p className="text-2xl font-bold text-foreground tabular">{value}</p>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-1">{label}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Top words */}
              {report.topWords.length > 0 && (
                <section>
                  <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em] mb-3">Most Frequently Used Words / Symbols</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {report.topWords.map(([word, count]) => (
                      <span
                        key={word}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 rounded text-xs font-semibold"
                      >
                        {word}
                        <span className="bg-primary text-white text-[10px] font-mono rounded px-1.5 py-0.5">{count}</span>
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* Routines */}
              {report.routines.length > 0 && (
                <section>
                  <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em] mb-3">Scheduled Routines</h3>
                  <div className="overflow-hidden rounded-md border border-border">
                    <table className="w-full text-sm">
                      <thead className="bg-card-elevated">
                        <tr>
                          <th className="text-left px-4 py-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Routine</th>
                          <th className="text-left px-4 py-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Time</th>
                          <th className="text-left px-4 py-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {report.routines.map(r => (
                          <tr key={r.id} className="hover:bg-accent transition-colors">
                            <td className="px-4 py-2.5 font-semibold text-foreground text-sm">{r.emoji} {r.name}</td>
                            <td className="px-4 py-2.5 text-muted-foreground capitalize text-xs">{r.time_of_day || 'Any time'}</td>
                            <td className="px-4 py-2.5">
                              <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase border ${r.is_active ? 'bg-success/10 text-success border-success/30' : 'bg-muted text-muted-foreground border-border'}`}>
                                {r.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              <div className="border-t border-border pt-4 text-[11px] text-muted-foreground font-mono">
                <p>Generated by VocaLink Care Portal · {new Date(report.generatedAt).toLocaleString('en-AU')} · {report.generatedBy}</p>
                <p className="mt-1">CavenLink Pty Ltd · NDIS Practice Standards · Australian Privacy Act 1988 Compliant</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}