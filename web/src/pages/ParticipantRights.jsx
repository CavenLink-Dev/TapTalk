import TopBar from '@/components/layout/TopBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookOpen, Heart, Scale, Shield, Phone, ExternalLink, MessageSquare, Users, FileText } from 'lucide-react';

const RIGHTS = [
  {
    icon: Heart,
    title: 'Right to Dignity and Respect',
    color: 'text-red-500 bg-red-50 dark:bg-red-950/30',
    points: [
      'You have the right to be treated with dignity and respect at all times.',
      'Your cultural, religious, and personal values will be respected.',
      'You will not be subjected to abuse, neglect, or discrimination.',
    ],
  },
  {
    icon: MessageSquare,
    title: 'Right to Communication Support',
    color: 'text-blue-500 bg-blue-50 dark:bg-blue-950/30',
    points: [
      'You have the right to communicate in whatever way works best for you.',
      'Your AAC device and communication boards belong to you and are under your control.',
      'Carers are here to support your communication — not replace or override it.',
      'You can change what symbols and phrases are on your boards at any time.',
    ],
  },
  {
    icon: Scale,
    title: 'Right to Privacy',
    color: 'text-purple-500 bg-purple-50 dark:bg-purple-950/30',
    points: [
      'Your personal information is protected under the Australian Privacy Act 1988.',
      'Only assigned carers can see your communication data.',
      'You can ask to see all data held about you at any time.',
      'You can ask for your data to be deleted at any time.',
    ],
  },
  {
    icon: Users,
    title: 'Right to Choose Your Supports',
    color: 'text-green-500 bg-green-50 dark:bg-green-950/30',
    points: [
      'You choose who supports you and how.',
      'You can change your support workers at any time.',
      'Your NDIS plan is about your goals — not anyone else\'s.',
    ],
  },
  {
    icon: FileText,
    title: 'Right to Make Complaints',
    color: 'text-orange-500 bg-orange-50 dark:bg-orange-950/30',
    points: [
      'You have the right to make a complaint without fear of consequences.',
      'You can complain to the NDIS Quality and Safeguards Commission.',
      'You can have an advocate support you in making complaints.',
    ],
  },
];

const CONTACTS = [
  { label: 'NDIS Commission (Complaints)', phone: '1800 035 544', url: 'https://www.ndiscommission.gov.au' },
  { label: 'Disability Advocacy Network Australia (DANA)', phone: '02 6241 0020', url: 'https://www.dana.org.au' },
  { label: 'Australian Human Rights Commission', phone: '1300 656 419', url: 'https://www.humanrights.gov.au' },
  { label: 'NDIS Plan Review / Complaints', phone: '1800 800 110', url: 'https://www.ndis.gov.au/contact' },
];

export default function ParticipantRights() {
  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Participant Rights" subtitle="Your rights under the NDIS Code of Conduct and Australian law" />
      <div className="p-6 max-w-4xl mx-auto space-y-5 animate-fade-in">

        <div className="ndis-gradient rounded-2xl p-6 text-white">
          <BookOpen className="w-8 h-8 mb-3 opacity-90" />
          <h2 className="text-xl font-bold mb-2">Every participant has rights.</h2>
          <p className="text-white/85 text-sm leading-relaxed">
            The NDIS supports Australians with disability to live the life they choose. As a VocaLink participant, you have legal rights that must be respected at all times. This page explains those rights in plain language.
          </p>
        </div>

        <div className="space-y-4">
          {RIGHTS.map(({ icon: RightIcon, title, color, points }) => (
            <Card key={title} className="border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg ${color} flex items-center justify-center`}>
                    <RightIcon className="w-4 h-4" />
                  </div>
                  {title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {points.map(p => (
                    <li key={p} className="flex items-start gap-2.5 text-sm text-foreground/80">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                      {p}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Help contacts */}
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Phone className="w-4 h-4 text-primary" /> If You Need Help
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {CONTACTS.map(({ label, phone, url }) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-border/20 last:border-0">
                <div>
                  <p className="text-sm font-medium text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground">{phone}</p>
                </div>
                <a href={url} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                    Visit <ExternalLink className="w-3 h-3" />
                  </Button>
                </a>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}