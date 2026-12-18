import { describe, expect, it } from 'vitest';
import { policyBlocks } from '@/utils/policyPages';

describe('policyBlocks', () => {
  it('turns short first lines into headings and keeps paragraphs', () => {
    const text = 'Gold Weight Variance\nEach piece is handmade.\nWeights may vary.\n\nAll prices include GST.\n\nReturns';
    expect(policyBlocks(text)).toEqual([
      { heading: 'Gold Weight Variance', body: 'Each piece is handmade.\nWeights may vary.' },
      { heading: '', body: 'All prices include GST.' },
      { heading: 'Returns', body: '' },
    ]);
  });
});
