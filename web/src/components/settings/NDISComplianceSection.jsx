import { useState } from 'react';
import { Shield, AlertTriangle, FileText, CheckCircle2, BookOpen, Scale, Users, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const COMPLIANCE_ITEMS = [
  {
    id: 'restrictive_practices',
    title: 'Restrictive Practices (SA)',
    icon: Scale,
    priority: 'critical',
    deadline: 'Ongoing',
    description: 'South Australia has new restrictive practice laws. All authorised restrictive practices must be documented, monitored, and reported in accordance with SA legislation and NDIS Commission requirements.',
    requirements: [
      'Behaviour support plan with restrictive practices authorised by SA regulator',
      'Regular monitoring and review of each use',
      'Reporting to NDIS Commission within required timeframes',
      'Staff training on lawful use and alternatives',
    ],
    status: 'pending',
  },
  {
    id: 'mandatory_registration',
    title: 'Mandatory NDIS Registration',
    icon: Shield,
    priority: 'critical',
    deadline: '1 July 2026',
    description: 'From 1 July 2026, Supported Independent Living (SIL) providers and platform providers must be registered with the NDIS Commission. Criminal penalties apply for operating without required registration.',
    requirements: [
      'Determine if your services require mandatory registration',
      'Complete NDIS Commission audit process',
      'Implement NDIS Practice Standards',
      'Maintain ongoing compliance documentation',
    ],
    status: 'pending',
  },
  {
    id: 'worker_screening',
    title: 'NDIS Worker Screening',
    icon: Users,
    priority: 'high',
    deadline: 'Ongoing',
    description: 'All workers in risk-assessed roles for registered providers must hold a valid NDIS Worker Screening Check clearance. South Australia issues NDIS Worker Check clearances.',
    requirements: [
      'Verify all workers have current screening clearance',
      'Track expiry dates and renewals',
      'Maintain worker screening register',
      'Ensure interim arrangements comply with SA legislation',
    ],
    status: 'pending',
  },
  {
    id: 'incident_management',
    title: 'Incident Management & Reportable Incidents',
    icon: AlertTriangle,
    priority: 'critical',
    deadline: '24 hours',
    description: 'Registered providers must notify the NDIS Commission of reportable incidents within 24 hours. All incidents must be recorded, investigated, and managed according to NDIS Practice Standards.',
    requirements: [
      'Implement incident management system',
      'Identify and classify reportable incidents (6 categories)',
      'Notify NDIS Commission within 24 hours',
      'Investigate and take corrective action',
      'Maintain incident records for audit',
    ],
    status: 'pending',
  },
  {
    id: 'code_of_conduct',
    title: 'NDIS Code of Conduct',
    icon: BookOpen,
    priority: 'high',
    deadline: 'Ongoing',
    description: 'All NDIS providers, workers, and key personnel must comply with the NDIS Code of Conduct, which defines expected behaviour, culture, and service delivery standards.',
    requirements: [
      'Train all workers on Code requirements',
      'Implement Code of Conduct compliance procedures',
      'Monitor and address breaches',
      'Promote rights-based culture',
    ],
    status: 'pending',
  },
  {
    id: 'practice_standards',
    title: 'NDIS Practice Standards',
    icon: FileText,
    priority: 'high',
    deadline: 'Ongoing',
    description: 'Registered providers must meet NDIS Practice Standards covering rights, participation, governance, operational management, and service delivery.',
    requirements: [
      'Core Module: Rights, governance, service delivery',
      'Supplementary Modules: High-intensity supports, behaviour support',
      'Regular internal audits',
      'External certification audit (3-year cycle)',
    ],
    status: 'pending',
  },
  {
    id: 'privacy_act',
    title: 'Australian Privacy Act 1988',
    icon: Shield,
    priority: 'high',
    deadline: 'Ongoing',
    description: 'NDIS providers must comply with Australian Privacy Principles for collection, use, storage, and disclosure of personal information.',
    requirements: [
      'Implement privacy policy and procedures',
      'Obtain informed consent for data collection',
      'Enable participant data access requests',
      'Maintain secure data storage and transmission',
      'Report eligible data breaches to OAIC',
    ],
    status: 'pending',
  },
  {
    id: 'complaints_management',
    title: 'Complaints Management',
    icon: Clock,
    priority: 'medium',
    deadline: 'Ongoing',
    description: 'Providers must have systems to receive, manage, and resolve complaints in accordance with NDIS Commission requirements.',
    requirements: [
      'Accessible complaints process',
      'Fair and timely investigation',
      'Documentation and resolution tracking',
      'Learning from complaints for improvement',
    ],
    status: 'pending',
  },
];

function ComplianceCard({ item, onExpand }) {
  const Icon = item.icon;
  const priorityColors = {
    critical: 'bg-destructive/10 text-destructive border-destructive/30',
    high: 'bg-warning/10 text-warning border-warning/30',
    medium: 'bg-primary/10 text-primary border-primary/30',
  };

  return (
    <div
      className="ios-press p-5 bg-card-elevated border border-border rounded-2xl hover:border-primary/30 transition-colors cursor-pointer"
      onClick={() => onExpand(item)}
    >
      <div className="flex items-start gap-4">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
          item.priority === 'critical' ? 'bg-destructive/10' :
          item.priority === 'high' ? 'bg-warning/10' : 'bg-primary/10'
        }`}>
          <Icon className={`w-5 h-5 ${
            item.priority === 'critical' ? 'text-destructive' :
            item.priority === 'high' ? 'text-warning' : 'text-primary'
          }`} strokeWidth={2} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <h3 className="font-semibold text-foreground text-[14px] leading-snug">{item.title}</h3>
            <Badge variant="outline" className={`text-[10px] font-semibold uppercase tracking-wider shrink-0 ${priorityColors[item.priority]}`}>
              {item.priority}
            </Badge>
          </div>
          <p className="text-[12px] text-muted-foreground mt-1.5 leading-relaxed line-clamp-2">{item.description}</p>
          <div className="flex items-center gap-3 mt-2.5 flex-wrap">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" /> {item.deadline}
            </span>
            <span className="text-muted-foreground/30">·</span>
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <FileText className="w-3 h-3" /> {item.requirements.length} requirements
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ComplianceDetail({ item, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-card border border-border rounded-t-3xl sm:rounded-2xl w-full sm:max-w-2xl p-6 shadow-2xl animate-slide-up sm:animate-ios-pop max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
              item.priority === 'critical' ? 'bg-destructive/10' :
              item.priority === 'high' ? 'bg-warning/10' : 'bg-primary/10'
            }`}>
              <item.icon className={`w-6 h-6 ${
                item.priority === 'critical' ? 'text-destructive' :
                item.priority === 'high' ? 'text-warning' : 'text-primary'
              }`} strokeWidth={2} />
            </div>
            <div>
              <h2 className="font-bold text-foreground text-[17px] leading-snug">{item.title}</h2>
              <p className="text-[12px] text-muted-foreground mt-0.5">Deadline: {item.deadline}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors text-sm font-semibold shrink-0">Close</button>
        </div>

        <div className="space-y-5">
          <div className="p-4 bg-muted/40 rounded-2xl border border-border">
            <p className="text-[13px] text-foreground leading-relaxed">{item.description}</p>
          </div>

          <div>
            <h3 className="text-[12px] font-bold text-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary" /> Requirements
            </h3>
            <ul className="space-y-2">
              {item.requirements.map((req, i) => (
                <li key={i} className="flex items-start gap-2.5 p-3 bg-card-elevated rounded-xl border border-border">
                  <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-[10px] font-bold text-primary">{i + 1}</span>
                  </div>
                  <p className="text-[13px] text-foreground leading-relaxed flex-1">{req}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-border">
            <Badge variant="outline" className={`text-[10px] font-semibold uppercase tracking-wider ${
              item.status === 'compliant' ? 'bg-success/10 text-success border-success/30' : 'bg-warning/10 text-warning border-warning/30'
            }`}>
              Status: {item.status}
            </Badge>
            <Button size="lg" className="gap-2 h-11">
              <FileText className="w-4 h-4" /> Download Compliance Guide
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function NDISComplianceSection() {
  const [selectedItem, setSelectedItem] = useState(null);

  return (
    <div className="card-cl p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[13px] font-bold text-foreground">NDIS Compliance Requirements (South Australia)</h2>
          <p className="text-[12px] text-muted-foreground mt-1">Critical legal obligations for NDIS providers and workers in Adelaide, SA.</p>
        </div>
        <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/30 text-[10px] font-semibold uppercase tracking-wider shrink-0">
          {COMPLIANCE_ITEMS.filter(i => i.priority === 'critical').length} Critical
        </Badge>
      </div>

      <div className="callout p-5 rounded-2xl bg-warning/5 border-warning/30">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-warning mt-0.5 shrink-0" />
          <div>
            <p className="text-[12px] text-warning font-semibold mb-1">Important: NDIS Regulatory Changes 2026</p>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              The NDIS Amendment (Integrity and Safeguarding) Act 2025 introduces criminal penalties for operating without required registration. 
              Mandatory registration for SIL and platform providers begins 1 July 2026.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3">
        {COMPLIANCE_ITEMS.map(item => (
          <ComplianceCard key={item.id} item={item} onExpand={setSelectedItem} />
        ))}
      </div>

      {selectedItem && <ComplianceDetail item={selectedItem} onClose={() => setSelectedItem(null)} />}
    </div>
  );
}