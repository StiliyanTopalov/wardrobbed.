import { fitFromSteps, parseSize, resolveFit, sizeSteps } from '../fit';

const profile = { size_top: 'M', size_bottom: '32' };

describe('parseSize', () => {
  it.each([
    ['M', { kind: 'letter', index: 3 }],
    [' xl ', { kind: 'letter', index: 5 }],
    ['2XL', { kind: 'letter', index: 6 }],
    ['32', { kind: 'number', value: 32 }],
    ['W32 L34', { kind: 'number', value: 32 }],
    ['32/34', { kind: 'number', value: 32 }],
    ['EU 48', { kind: 'number', value: 48 }],
  ])('%s', (raw, expected) => expect(parseSize(raw)).toEqual(expected));

  it('returns null for empty/unknown', () => {
    expect(parseSize('')).toBeNull();
    expect(parseSize(null)).toBeNull();
    expect(parseSize('one size')).toBeNull();
  });
});

describe('sizeSteps', () => {
  it('letters', () => {
    expect(sizeSteps('XL', 'M')).toBe(2);
    expect(sizeSteps('L', 'M')).toBe(1);
    expect(sizeSteps('m', 'M')).toBe(0);
    expect(sizeSteps('S', 'M')).toBe(-1);
  });
  it('numbers step by 2, half step rounds toward zero', () => {
    expect(sizeSteps('36', '32')).toBe(2);
    expect(sizeSteps('34', '32')).toBe(1);
    expect(sizeSteps('33', '32')).toBe(0);
    expect(sizeSteps('31', '32')).toBe(0);
    expect(sizeSteps('30', '32')).toBe(-1);
  });
  it('mixed systems → null', () => {
    expect(sizeSteps('M', '32')).toBeNull();
    expect(sizeSteps('M', null)).toBeNull();
  });
});

describe('fitFromSteps (SPEC 4.2)', () => {
  it.each([
    [3, 'oversized'],
    [2, 'oversized'],
    [1, 'relaxed'],
    [0, 'regular'],
    [-1, 'slim'],
    [-2, 'skinny'],
  ] as const)('%i → %s', (steps, fit) => expect(fitFromSteps(steps)).toBe(fit));
});

describe('resolveFit', () => {
  it('size wins over AI guess, full confidence', () => {
    expect(
      resolveFit({
        category: 'top',
        itemSize: 'XL',
        profile,
        aiGuess: 'regular',
        aiConfidence: 0.9,
      }),
    ).toEqual({ fit: 'oversized', source: 'size', confidence: 1 });
  });

  it('bottoms use size_bottom', () => {
    expect(
      resolveFit({
        category: 'bottom',
        itemSize: '34',
        profile,
        aiGuess: null,
        aiConfidence: null,
      }),
    ).toMatchObject({ fit: 'relaxed', source: 'size' });
  });

  it('falls back to AI with confidence capped at 0.5', () => {
    expect(
      resolveFit({
        category: 'top',
        itemSize: null,
        profile,
        aiGuess: 'relaxed',
        aiConfidence: 0.9,
      }),
    ).toEqual({ fit: 'relaxed', source: 'ai', confidence: 0.5 });
  });

  it('no fit for footwear/bags/accessories', () => {
    expect(
      resolveFit({
        category: 'footwear',
        itemSize: '43',
        profile,
        aiGuess: 'regular',
        aiConfidence: 0.9,
      }).fit,
    ).toBeNull();
  });
});
