import { useState } from 'react';
import TopBar from '@/components/layout/TopBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ShieldCheck, CheckCircle2, AlertCircle, Clock, ExternalLink, FileText, Users } from 'lucide-react';

const COMPLIANCE_ITEMS = [
  { category: 'NDIS Registration', items: [
    { label: 'Provider Registration Number on file', status: 'complete' },
    { label: 'NDIS Practice Standards compliance reviewed', status: 'complete' },
    { label: 'Annual self-assessment completed', status: 'pending' },
    { label: 'Quality indicator evidence documented', status: 'pending' },
  ]},
  { category: 'Worker Screening', items: [
    { label: 'All workers have valid NDIS Worker Screening clearance', status: 'warning' },
    { label: 'Worker screening expiry dates tracked', status: 'complete' },
    { label: 'Police checks current (< 3 years)', status: 'complete' },
  ]},
  { category: 'Privacy & Data', items: [
    { label: 'Privacy Policy published and accessible', status: 'complete' },
    { label: 'Data retention policy in place', status: 'complete' },
    { label: 'Participant data deletion process documented', status: 'pending' },
    { label: 'Notifiable Data Breach plan in place', status: 'warning' },
  ]},
  { category: 'Safeguarding', items: [
    { label: 'Mandatory reporting procedures trained', status: 'complete' },
    { label: 'Abuse & neglect policy current', status: 'complete' },
    { label: 'Restrictive practices register maintained', status: 'pending' },
    { label: 'Behaviour support plans reviewed', status: 'warning' },
  ]},
  { category: 'Code of Conduct', items: [
    { label: 'All workers signed NDIS Code of Conduct', status: 'complete' },
    { label: 'Annual code of conduct refresher completed', status: 'pending' },
    { label: 'Complaint handling process documented', status: 'complete' },
  ]},
];

const STATUS = {
  complete: { label: 'Complete', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  pending: { label: 'Action Needed', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
  warning: { label: 'Review', color: 'bg-orange-100 text-orange-700', icon: AlertCircle },
};

export default function Compliance() {
  const allItems = COMPLIANCE_ITEMS.flatMap(c => c.items);
  const complete = allItems.filter(i => i.status === 'complete').length;
  const score = Math.round((complete / allItems.length) * 100);

  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Compliance Centre" subtitle="NDIS registration, worker screening, and safeguarding compliance" />
      <div className="p-6 max-w-5xl mx-auto space-y-5 animate-fade-in">

        {/* Score */}
        <Card className="border-border/50 overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center gap-6">
              <div className="relative w-24 h-24 flex-shrink-0">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="hsl(var(--muted))" strokeWidth="3" />
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="hsl(var(--primary))" strokeWidth="3"
                    strokeDasharray={`${score} ${100 - score}`} strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xl font-bold text-foreground">{score}%</span>
                </div>
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">Compliance Score</h2>
                <p className="text-sm text-muted-foreground">{complete} of {allItems.length} items complete</p>
                <div className="flex gap-3 mt-3">
                  <Badge className="bg-yellow-100 text-yellow-700 text-xs">{allItems.filter(i => i.status === 'pending').length} Action Items</Badge>
                  <Badge className="bg-orange-100 text-orange-700 text-xs">{allItems.filter(i => i.status === 'warning').length} Reviews Due</Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Categories */}
        <div className="space-y-4">
          {COMPLIANCE_ITEMS.map(cat => (
            <Card key={cat.category} className="border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  {cat.category}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {cat.items.map(item => {
                  const s = STATUS[item.status];
                  const Icon = s.icon;
                  return (
                    <div key={item.label} className="flex items-center gap-3 py-2 border-b border-border/20 last:border-0">
                      <Icon className={`w-4 h-4 flex-shrink-0 ${item.status === 'complete' ? 'text-green-600' : item.status === 'warning' ? 'text-orange-600' : 'text-yellow-600'}`} />
                      <span className="flex-1 text-sm text-foreground">{item.label}</span>
                      <Badge className={`text-[9px] h-4 flex-shrink-0 ${s.color}`}>{s.label}</Badge>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Resources */}
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">NDIS Compliance Resources</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {[
              { label: 'NDIS Quality & Safeguards Commission', url: 'https://www.ndiscommission.gov.au' },
              { label: 'NDIS Code of Conduct', url: 'https://www.ndiscommission.gov.au/workers/ndis-code-conduct' },
              { label: 'Worker Screening Clearance', url: 'https://www.ndiscommission.gov.au/workers/worker-screening' },
              { label: 'Reportable Incidents Guide', url: 'https://www.ndiscommission.gov.au/providers/reportable-incidents' },
              { label: 'OAIC — Australian Privacy Act', url: 'https://www.oaic.gov.au/privacy/the-privacy-act' },
            ].map(({ label, url }) => (
              <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-muted/40 transition-colors group">
                <span className="text-sm text-foreground group-hover:text-primary transition-colors">{label}</span>
                <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
              </a>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}