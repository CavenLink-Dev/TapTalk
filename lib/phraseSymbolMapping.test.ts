import { describe, expect, it } from 'vitest';

import { buildPhraseCandidates } from './phraseSymbolMapping';

describe('buildPhraseCandidates', () => {
  it('keeps yes and thank you semantically distinct', () => {
    const yes = buildPhraseCandidates('yes');
    const thankYou = buildPhraseCandidates('thank you');

    expect(yes[0]?.word).toBe('yes');
    expect(thankYou[0]?.word).toBe('thank you');
    expect(thankYou.some((entry) => entry.word === 'yes')).toBe(false);
  });

  it('maps not-happy style phrases to emotion fallbacks', () => {
    const candidates = buildPhraseCandidates('I am not happy');
    const words = candidates.map((entry) => entry.word);

    expect(words).toContain('angry');
    expect(words).toContain('sad');
  });

  it('maps refusal phrases to refusal symbols', () => {
    const candidates = buildPhraseCandidates("I don't want to");
    const words = candidates.map((entry) => entry.word);

    expect(words).toContain("don't want");
    expect(words).toContain('stop');
    expect(words).toContain('no');
  });

  it('covers common quick-phrase style mappings', () => {
    const pain = buildPhraseCandidates("I'm in pain").map((entry) => entry.word);
    const love = buildPhraseCandidates('I love you').map((entry) => entry.word);

    expect(pain).toContain('pain');
    expect(pain).toContain('hurt');
    expect(love[0]).toBe('i love you');
  });
});
