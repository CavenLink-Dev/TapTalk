export type ScoreTuple = [string, number];

export interface CompactTemplate {
  id: string;
  pattern: string[];
  slots?: Record<string, string[]>;
  keywords: string[];
  score: number;
}

export interface ExpandedTemplate {
  text: string;
  keywords: string[];
  score: number;
}

export interface VocabPack {
  version: number;
  checksum: string;
  updatedAt: string;
  trigrams: Record<string, ScoreTuple[]>;
  bigrams: Record<string, ScoreTuple[]>;
  templates: CompactTemplate[];
  typoSeeds: Record<string, string>;
  domainWords: string[];
}

export interface VocabPackManifest {
  version: number;
  checksum: string;
  updatedAt: string;
  path: string;
}
