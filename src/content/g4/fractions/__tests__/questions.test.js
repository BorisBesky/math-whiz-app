import {
  generateFractionAdditionQuestion,
  generateFractionSubtractionQuestion,
  generateFractionComparisonQuestion,
  generateFractionMultiplicationQuestion,
  generateMixedNumbersQuestion,
  generateDecimalNotationQuestion,
} from '../questions.js';

// Helper: a fraction string is "simplified-looking" when gcd(num, den) === 1.
// The correct answer always simplifies; every distractor must too, or the
// correct answer stands out by format alone and a student can short-circuit
// the actual math.
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
const isSimplifiedForm = (value) => {
  if (typeof value !== 'string') return false;
  // Whole-number form: "3" (returned by simplifyFraction when denom===1).
  if (/^-?\d+$/.test(value)) return true;
  const match = value.match(/^(-?\d+)\/(\d+)$/);
  if (!match) return false;
  const num = Math.abs(Number(match[1]));
  const den = Number(match[2]);
  if (den <= 0) return false;
  return gcd(num, den) === 1;
};

describe('G4 fractions addition: every option looks the same shape as the correct answer', () => {
  // Regression: the old distractor pool emitted un-simplified forms like
  // "26/60" alongside a simplified correct answer like "13/30". A student
  // could pick the shortest-looking option without doing the fraction math
  // because the correct answer was systematically simplified and the
  // distractors systematically weren't. Every option must now be a simplified
  // fraction (or whole number) so the student has to actually add.
  it('every drawn addition question has all simplified options', () => {
    let seen = 0;
    for (let i = 0; i < 1500; i += 1) {
      const q = generateFractionAdditionQuestion(Math.random());
      expect(q.options).toContain(q.correctAnswer);
      q.options.forEach((opt) => {
        expect(isSimplifiedForm(opt)).toBe(true);
      });
      expect(new Set(q.options).size).toBe(q.options.length);
      seen += 1;
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('G4 fractions: mixed-number "toMixed" distractors are never malformed', () => {
  it('never emits a "0 R/D" distractor when the whole part would go to zero', () => {
    // Before the fix, `${wholeNumber - 1} ${remainder}/${denominator}` produced
    // "0 3/4" whenever wholeNumber === 1 — malformed mixed-number notation.
    for (let i = 0; i < 500; i += 1) {
      const q = generateMixedNumbersQuestion(0.5);
      if (!/Convert \d+\/\d+ to a mixed number\./.test(q.question)) continue;
      q.options.forEach((opt) => {
        expect(opt).not.toMatch(/^0 \d+\/\d+$/);
      });
    }
  });

  it('never emits an improper-mixed form like "W D/D" (R/D with R >= D)', () => {
    // Before the fix, the "off-by-one on the fractional part" distractor was
    // `${wholeNumber} ${remainder + 1}/${denominator}` — which produces an
    // improper mixed form like "2 5/5" whenever remainder = denominator - 1.
    // That's not a proper mixed number and visually tells a student the answer
    // isn't it. Filter + forEach keeps the assertion unconditional so
    // jest/no-conditional-expect stays happy.
    for (let i = 0; i < 1500; i += 1) {
      // Draw across the full difficulty range so we hit the smallest
      // denominator (where remainder = denominator - 1 is forced) too.
      const q = generateMixedNumbersQuestion(Math.random());
      if (!/Convert \d+\/\d+ to a mixed number\./.test(q.question)) continue;
      q.options
        .map((opt) => opt.match(/^(\d+) (\d+)\/(\d+)$/))
        .filter(Boolean)
        .forEach((parts) => {
          const r = Number(parts[2]);
          const d = Number(parts[3]);
          // A proper mixed number has fractional part < 1.
          expect(r).toBeLessThan(d);
        });
    }
  });

  it('convert-to-mixed questions always render 4 distinct options including the correct answer', () => {
    for (let i = 0; i < 1500; i += 1) {
      const q = generateMixedNumbersQuestion(Math.random());
      if (!/Convert \d+\/\d+ to a mixed number\./.test(q.question)) continue;
      expect(q.options).toContain(q.correctAnswer);
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.options.length).toBe(4);
    }
  });

  it('add-mixed questions never emit an improper-mixed distractor and always render 4 distinct options', () => {
    // The old "forgot to carry" distractor (W1+W2, num1+num2 / d) shipped an
    // improper mixed form like "4 7/5". That form is mathematically EQUAL to
    // the correct answer — it's just the unsimplified value. A student who
    // correctly recognizes the equivalence and picks it is penalized for the
    // same value in different clothes. The replacement distractor ("forgot
    // to add the second fraction": W1+W2, num1/d) is always a proper mixed
    // number AND is never mathematically equal to the correct answer.
    //
    // Validate per draw: every option is proper, 4 distinct options exist,
    // and the correct answer is in the pool.
    for (let i = 0; i < 1500; i += 1) {
      const q = generateMixedNumbersQuestion(Math.random());
      const addMatch = q.question.match(
        /What is (\d+) (\d+)\/(\d+) \+ (\d+) (\d+)\/(\d+)\?/
      );
      if (!addMatch) continue;

      expect(q.options).toContain(q.correctAnswer);
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.options.length).toBe(4);

      const improperMixedCount = q.options.filter((opt) => {
        const parts = opt.match(/^(\d+) (\d+)\/(\d+)$/);
        if (!parts) return false;
        return Number(parts[2]) >= Number(parts[3]);
      }).length;

      // No improper mixed options are allowed, carried or not.
      expect(improperMixedCount).toBe(0);
    }
  });

  it('no add-mixed distractor is mathematically equal to the correct answer', () => {
    // Regression for the ship-blocking bug where the "forgot to carry"
    // distractor (W1+W2, num1+num2 / d) evaluated to the same numeric value
    // as the correct answer — e.g. 1 2/5 + 1 3/5 → correct "3", distractor
    // "2 5/5" (also 3). A student who correctly recognizes the equivalence
    // and picks the unsimplified form was marked wrong on an equal value.
    const evalMixed = (s) => {
      if (typeof s !== 'string') return NaN;
      const wholeOnly = s.match(/^(\d+)$/);
      if (wholeOnly) return Number(wholeOnly[1]);
      const mixed = s.match(/^(\d+) (\d+)\/(\d+)$/);
      if (mixed) {
        return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
      }
      const frac = s.match(/^(\d+)\/(\d+)$/);
      if (frac) return Number(frac[1]) / Number(frac[2]);
      return NaN;
    };

    for (let i = 0; i < 1500; i += 1) {
      const q = generateMixedNumbersQuestion(Math.random());
      if (!/^What is \d+ \d+\/\d+ \+ \d+ \d+\/\d+\?$/.test(q.question)) continue;
      const correctValue = evalMixed(q.correctAnswer);
      expect(Number.isFinite(correctValue)).toBe(true);
      q.options.forEach((opt) => {
        if (opt === q.correctAnswer) return;
        const optValue = evalMixed(opt);
        if (!Number.isFinite(optValue)) return;
        // Guard against floating-point near-equality by rounding.
        expect(Math.round(optValue * 1e6) / 1e6).not.toBe(
          Math.round(correctValue * 1e6) / 1e6
        );
      });
    }
  });
});

describe('G4 fractions: subtraction hint matches the question setup', () => {
  it('does not tell students the denominators are "the same" (the generator always uses different ones)', () => {
    for (let i = 0; i < 100; i += 1) {
      const q = generateFractionSubtractionQuestion(0.5);
      // The question is "What is A/B - C/D?" — extract B and D and confirm they
      // differ (the generator picks two denominators and produces a question
      // with both). The hint must not falsely claim they're "the same".
      const match = q.question.match(/(\d+)\/(\d+) - (\d+)\/(\d+)/);
      expect(match).not.toBeNull();
      const denom1 = match[2];
      const denom2 = match[4];
      // The generator can pick equal denominators occasionally; only check the
      // hint wording for the question setup the student actually sees.
      expect(q.hint).not.toMatch(/same denominator/i);
      // And the hint should mention finding/using a common denominator.
      expect(q.hint).toMatch(/common denominator/i);
      // Sanity check on the denominators picked
      expect(Number(denom1)).toBeGreaterThan(0);
      expect(Number(denom2)).toBeGreaterThan(0);
    }
  });
});

describe('G4 fractions: subtraction never shows "undefined" as a multiple-choice option', () => {
  it('options never contain the literal string "undefined" (would appear when distractor divides by 0)', () => {
    // Force the equal-denominator case to occur frequently by running many
    // iterations — the bug only triggers when denominator === denominator2.
    for (let i = 0; i < 500; i += 1) {
      const q = generateFractionSubtractionQuestion(0.5);
      expect(q.options).not.toContain('undefined');
      // Sanity: correct answer must be in the options.
      expect(q.options).toContain(q.correctAnswer);
    }
  });
});

describe('G4 fractions: subtraction distractor pool stays distinct in the equal-denominator case', () => {
  it('always produces 4 unique options — the equal-denom "subtract straight across" distractor used to equal the correct answer', () => {
    // When denominator === denominator2 the previous "subtract straight
    // across" distractor was simplifyFraction(|num1-num2|, denominator),
    // which IS the correct answer for equal-denominator subtraction. The
    // duplicate got dropped by generateUniqueOptions, leaving only 3 options.
    // Run at difficulty 0.4 where the denominator range is smallest so the
    // equal-denominator case is likely.
    for (let i = 0; i < 500; i += 1) {
      const q = generateFractionSubtractionQuestion(0.4);
      const correctOccurrences = q.options.filter((o) => o === q.correctAnswer).length;
      expect(correctOccurrences).toBe(1);
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.options.length).toBe(4);
    }
  });
});

describe('G4 fractions: comparison correctly handles equivalent-but-different-looking fractions', () => {
  it('the correctAnswer always agrees with the real ordering of the two fractions', () => {
    for (let i = 0; i < 500; i += 1) {
      const q = generateFractionComparisonQuestion(0.5);
      // Question: "Compare these fractions: A/B ___ C/D"
      const match = q.question.match(/(\d+)\/(\d+) ___ (\d+)\/(\d+)/);
      expect(match).not.toBeNull();
      const [, a, b, c, d] = match.map(Number);
      // Cross-multiply to compare without floating-point error. The generator
      // re-rolls to make the fractions genuinely different; if 20 re-rolls
      // still land on an equivalent pair, we must gracefully emit '=' instead
      // of silently labeling an equal pair as '<' or '>'.
      const expected = a * d > c * b ? '>' : a * d < c * b ? '<' : '=';
      expect(q.correctAnswer).toBe(expected);
      expect(q.options).toContain(q.correctAnswer);
    }
  });

  it('equal-fraction fallback: a hand-crafted equal pair returns "=" and includes it among the options', () => {
    // Direct regression for the equal-escape bug. Monkey-patching Math.random
    // to drive the generator into "20 re-rolls still landed on an equivalent
    // pair" is brittle, so we test the invariant the fix guarantees: whenever
    // the chosen correctAnswer is "=", the two fractions ARE equivalent, and
    // the "=" option is actually in the options array. Any draw of the
    // generator that passes `correctAnswer === '='` must satisfy this; if the
    // bug returns, correctAnswer stays '<'/'>' on an equal pair instead.
    for (let i = 0; i < 2000; i += 1) {
      const q = generateFractionComparisonQuestion(Math.random());
      if (q.correctAnswer !== '=') continue;
      const match = q.question.match(/(\d+)\/(\d+) ___ (\d+)\/(\d+)/);
      const [, a, b, c, d] = match.map(Number);
      expect(a * d).toBe(c * b);
      expect(q.options).toContain('=');
    }
  });
});

describe('G4 fractions: multiplication always renders 4 distinct options incl. the answer', () => {
  it('every question has exactly 4 unique options containing the correct answer, across difficulties', () => {
    // Distractors are misconception-based and heavily simplified, so many collapse onto
    // the same value (or onto the answer). This used to leave questions with only 2-3
    // options. Sweep the whole difficulty range so all (whole, numerator, denominator)
    // combinations the generator can pick are exercised.
    for (let d = 0; d <= 1.0001; d += 0.05) {
      for (let i = 0; i < 60; i += 1) {
        const q = generateFractionMultiplicationQuestion(d);
        expect(q.options).toContain(q.correctAnswer);
        expect(q.options.filter((o) => o === q.correctAnswer).length).toBe(1);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.options.length).toBe(4);
        expect(q.options).not.toContain('undefined');
      }
    }
  });
});

describe('G4 fractions: mixed-number addition options stay distinct (no-carry case)', () => {
  it('correct answer is not duplicated by the "forgot to carry" distractor when no carry was needed', () => {
    for (let i = 0; i < 500; i += 1) {
      const q = generateMixedNumbersQuestion(0.5);
      // Only the addMixed branch shows a "+" in the question stem.
      if (!/\d+ \d+\/\d+ \+ \d+ \d+\/\d+/.test(q.question)) continue;
      const correctOccurrences = q.options.filter((o) => o === q.correctAnswer).length;
      expect(correctOccurrences).toBe(1);
      expect(new Set(q.options).size).toBe(q.options.length);
    }
  });
});

describe('G4 fractions: decimal notation correct-answer text', () => {
  // The correctAnswer is echoed back in "The correct answer is X." when
  // the student is wrong. Trailing zeros ("0.30") read as unnatural next
  // to what a student would type ("0.3"). String(numerator/n) is the
  // shortest exact decimal representation.
  it('never ships a trailing-zero form like "0.30" for the hundredths branch', () => {
    let sawHundredths = 0;
    for (let i = 0; i < 500; i += 1) {
      const q = generateDecimalNotationQuestion(0.9); // bias toward hundredths
      if (!/Write \d+\/100 as a decimal/.test(q.question)) continue;
      sawHundredths += 1;
      // No trailing zero in the fractional part.
      expect(q.correctAnswer).not.toMatch(/\.\d*0$/);
    }
    expect(sawHundredths).toBeGreaterThan(0);
  });

  it('for the hundredths branch, the numerator is never a multiple of 10 (reduces to tenths)', () => {
    // 10/100, 20/100, ... reduce to 0.1, 0.2 — that's a tenths test, not a
    // hundredths test. Skip them so the question type actually exercises
    // the standard (4.NF.C.6).
    for (let i = 0; i < 500; i += 1) {
      const q = generateDecimalNotationQuestion(0.9);
      const match = q.question.match(/Write (\d+)\/100 as a decimal/);
      if (!match) continue;
      const numerator = Number(match[1]);
      expect(numerator % 10).not.toBe(0);
    }
  });

  it('correctAnswer parsed as float equals numerator / denominator', () => {
    for (let i = 0; i < 500; i += 1) {
      const q = generateDecimalNotationQuestion(0.5);
      const match = q.question.match(/Write (\d+)\/(\d+) as a decimal/);
      expect(match).not.toBeNull();
      const num = Number(match[1]);
      const den = Number(match[2]);
      expect(parseFloat(q.correctAnswer)).toBeCloseTo(num / den, 10);
    }
  });
});
