/**
 * lib/boardActivity.ts — Helper 6
 * Aggregates communication_logs for the past 7 days into a structured summary
 * for guardians and practitioners on the Care tab.
 */

import { supabase } from '@/lib/supabase';

export interface BoardActivitySummary {
  topWords: Array<{ word: string; count: number }>;
  topSentences: Array<{ sentence: string; count: number }>;
  peakTimeOfDay: 'morning' | 'afternoon' | 'evening' | 'night' | 'unknown';
  totalEvents: number;
  since: string;
}

type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

function getTimeOfDay(isoTimestamp: string): TimeOfDay {
  const hour = new Date(isoTimestamp).getHours();
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export async function getBoardActivitySummary(userId: string): Promise<BoardActivitySummary | null> {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('communication_logs')
    .select('utterance, timestamp')
    .eq('user_id', userId)
    .gte('timestamp', since)
    .order('timestamp', { ascending: false })
    .limit(500);

  if (error || !data || data.length === 0) return null;

  const wordFreq: Record<string, number> = {};
  const sentenceFreq: Record<string, number> = {};
  const timeFreq: Record<TimeOfDay, number> = { morning: 0, afternoon: 0, evening: 0, night: 0 };

  for (const row of data) {
    const text = (row.utterance ?? '').trim();
    if (!text) continue;
    if (text.split(/\s+/).length > 1) sentenceFreq[text] = (sentenceFreq[text] ?? 0) + 1;
    for (const token of text.split(/\s+/)) {
      const word = token.replace(/[^a-zA-Z']/g, '').toLowerCase();
      if (word.length > 1) wordFreq[word] = (wordFreq[word] ?? 0) + 1;
    }
    if (row.timestamp) timeFreq[getTimeOfDay(row.timestamp)] += 1;
  }

  const topWords = Object.entries(wordFreq).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([word, count]) => ({ word, count }));
  const topSentences = Object.entries(sentenceFreq).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([sentence, count]) => ({ sentence, count }));
  const peakTimeOfDay = (Object.entries(timeFreq).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'unknown') as BoardActivitySummary['peakTimeOfDay'];

  return { topWords, topSentences, peakTimeOfDay, totalEvents: data.length, since };
}
