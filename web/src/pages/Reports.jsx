import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import TopBar from '@/components/layout/TopBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { FileText, Download, Printer, Calendar, Users, BarChart2, AlertTriangle } from 'lucide-react';
import { format, subDays } from 'date-fns';

export default function Reports() {
  const [participants, setParticipants] = useState([]);
  const [selectedP, setSelectedP] = useState('');
  const [dateFrom, setDateFrom] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [dateTo, setDateTo] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [reportData, setReportData] = useState(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => { fetchParticipants(); }, []);

  const fetchParticipants = async () => {
    const { data } = await supabase.from('profiles').select('id, full_name, ndis_number, disability_type').eq('role', 'participant');
    setParticipants(data || []);
    if (data?.length) setSelectedP(data[0].id);
  };

  const generateReport = async () => {
    if (!selectedP) return;
    setGenerating(true);

    const participant = participants.find(p => p.id === selectedP);
    const [{ data: comms }, { data: routines }, { count: boardCount }] = await Promise.all([
      supabase.from('communication_logs').select('*').eq('user_id', selectedP).gte('created_at', dateFrom).lte('created_at', dateTo + 'T23:59:59'),
      supabase.from('routines').select('*').eq('user_id', selectedP),
      supabase.from('boards').select('*', { count: 'exact', head: true }).eq('user_id', selectedP),
    ]);

    const byType = (comms || []).reduce((acc, c) => { acc[c.type || 'symbol'] = (acc[c.type || 'symbol'] || 0) + 1; return acc; }, {});

    setReportData({
      participant,
      dateFrom, dateTo,
      totalComms: comms?.length || 0,
      byType,
      routineCount: routines?.length || 0,
      boardCount: boardCount || 0,
      generatedAt: new Date().toISOString(),
    });
    setGenerating(false);
  };

  const printReport = () => window.print();

  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Reports" subtitle="Generate NDIS-ready progress reports for plan reviews" />
      <div className="p-6 max-w-5xl mx-auto space-y-5 animate-fade-in">

        {/* Report Builder */}
        <Card className="border-border/50">
          <CardHeader className="pb-4">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" /> Generate Report
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-medium block mb-1.5">Participant</label>
                <select value={selectedP} onChange={e => setSelectedP(e.target.value)} className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm">
                  {participants.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium block mb-1.5">From Date</label>
                <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="h-9 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1.5">To Date</label>
                <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="h-9 text-sm" />
              </div>
            </div>
            <Button className="mt-4 h-9" onClick={generateReport} disabled={generating || !selectedP}>
              {generating ? 'Generating...' : 'Generate Report'}
            </Button>
          </CardContent>
        </Card>

        {/* Report Output */}
        {reportData && (
          <div id="report-output">
            <Card className="border-border/50 print:shadow-none">
              <CardHeader className="border-b border-border/50 pb-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 rounded-lg ndis-gradient flex items-center justify-center">
                        <FileText className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <p className="font-bold text-foreground">VocaLink Care — Progress Report</p>
                        <p className="text-xs text-muted-foreground">NDIS Communication Support Report</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap mt-3">
                      <Badge variant="secondary">Generated: {format(new Date(reportData.generatedAt), 'd MMM yyyy, HH:mm')}</Badge>
                      <Badge variant="secondary">Period: {format(new Date(reportData.dateFrom), 'd MMM')} – {format(new Date(reportData.dateTo), 'd MMM yyyy')}</Badge>
                    </div>
                  </div>
                  <div className="flex gap-2 print:hidden">
                    <Button variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={printReport}>
                      <Printer className="w-3.5 h-3.5" /> Print
                    </Button>
                    <Button size="sm" className="h-8 text-xs gap-1">
                      <Download className="w-3.5 h-3.5" /> Export PDF
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-5 space-y-6">
                {/* Participant Info */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">Participant Information</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Full Name', value: reportData.participant?.full_name || '—' },
                      { label: 'NDIS Number', value: reportData.participant?.ndis_number || '—' },
                      { label: 'Communication Need', value: reportData.participant?.disability_type || '—' },
                      { label: 'Report Period', value: `${format(new Date(dateFrom), 'd MMM')} – ${format(new Date(dateTo), 'd MMM yyyy')}` },
                    ].map(({ label, value }) => (
                      <div key={label} className="bg-muted/40 rounded-lg p-3">
                        <p className="text-[10px] text-muted-foreground">{label}</p>
                        <p className="text-sm font-semibold text-foreground mt-0.5">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Stats */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">Communication Summary</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Total Communications', value: reportData.totalComms, color: 'text-primary' },
                      { label: 'Symbol Taps', value: reportData.byType.symbol || 0, color: 'text-blue-600' },
                      { label: 'Phrases Used', value: reportData.byType.phrase || 0, color: 'text-green-600' },
                      { label: 'Active Boards', value: reportData.boardCount, color: 'text-purple-600' },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="bg-muted/40 rounded-lg p-3">
                        <p className="text-[10px] text-muted-foreground">{label}</p>
                        <p className={`text-2xl font-bold ${color}`}>{value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Communication by type */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">Communication Breakdown</h3>
                  <div className="space-y-2">
                    {Object.entries(reportData.byType).map(([type, count]) => (
                      <div key={type} className="flex items-center gap-3">
                        <span className="text-xs font-medium w-20 capitalize text-foreground">{type}</span>
                        <div className="flex-1 h-2 bg-muted rounded-full">
                          <div className="h-full bg-primary rounded-full transition-all" style={{ width: reportData.totalComms ? `${(count / reportData.totalComms) * 100}%` : '0%' }} />
                        </div>
                        <span className="text-xs text-muted-foreground w-8 text-right">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3 flex gap-2">
                  <AlertTriangle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-yellow-700 dark:text-yellow-400">
                    <strong>Disclaimer:</strong> This report is a support tool to assist NDIS plan reviews and should not replace clinical assessments. All data is sourced directly from the VocaLink communication database. Participant rights and dignity are upheld in accordance with the NDIS Code of Conduct.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}