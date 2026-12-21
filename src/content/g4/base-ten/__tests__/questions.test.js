import {
  generateRoundingQuestion,
  generateAdditionWordProblemQuestion,
  generateMultiDigitArithmeticQuestion,
  generatePlaceValueQuestion,
  generateDecimalExpandedFormQuestion,
  generateDecimalPlaceRelationshipQuestion,
  generateMultiStepWordProblemQuestion,
  generateMultiDigitDivisionQuestion,
} from '../questions.js';

describe('G4 base-ten: rounding never shows negative multiple-choice options', () => {
  it('does not emit negative-number distractors at any difficulty', () => {
    // At high difficulty the number could still be relatively small (e.g.
    // 11,234) while the selected place could be "millions" (divisor
    // 1,000,000). The old code would emit `rounded - divisor` = -1,000,000
    // as a distractor. Run many iterations across the difficulty band.
    const difficulties = [0.0, 0.3, 0.5, 0.8, 1.0];
    for (const d of difficulties) {
      for (let i = 0; i < 300; i += 1) {
        const q = generateRoundingQuestion(d);
        for (const opt of q.options) {
          const value = parseInt(opt, 10);
          expect(value).toBeGreaterThan(0);
        }
      }
    }
  });

  it('correct answer is always in options and options are distinct', () => {
    for (let i = 0; i < 300; i += 1) {
      const q = generateRoundingQuestion(1.0);
      expect(q.options).toContain(q.correctAnswer);
      expect(new Set(q.options).size).toBe(q.options.length);
    }
  });
});

describe('G4 base-ten: multi-step word problems never show negative distractors', () => {
  it('every multiple-choice option is a non-negative integer', () => {
    // Regression: the "below" distractor was `(answer - 5000)` with no clamp,
    // so a real question like a 3,200-ticket balance would offer "-1800" as
    // a possible answer. 4th graders should never see negatives in
    // scenarios about tickets, supplies, or fundraising dollars.
    const difficulties = [0.6, 0.7, 0.8, 0.9, 1.0];
    for (const d of difficulties) {
      for (let i = 0; i < 300; i += 1) {
        const q = generateMultiStepWordProblemQuestion(d);
        for (const opt of q.options) {
          expect(opt).not.toMatch(/^-/);
          expect(Number(opt)).toBeGreaterThanOrEqual(0);
        }
        // Options remain distinct and the correct answer is always present.
        expect(q.options).toContain(q.correctAnswer);
        expect(new Set(q.options).size).toBe(q.options.length);
      }
    }
  });
});

describe('G4 base-ten: addition word problem — library scenario mentions the correct item types', () => {
  it('the "how many altogether" closing sentence uses the item types that appear in the setup', () => {
    // The old scenario hardcoded "How many books and magazines do they have
    // altogether?" even when the collection types were e.g. ["novels",
    // "textbooks"] — nonsense because there are no magazines in the setup.
    const libraryQuestions = [];
    for (let i = 0; i < 500; i += 1) {
      const q = generateAdditionWordProblemQuestion(0.5);
      const setupMatch = q.question.match(/Library has [\d,]+ ([\w' ]+?) and [\d,]+ ([\w' ]+?)\./);
      if (setupMatch) {
        libraryQuestions.push({ question: q.question, type1: setupMatch[1], type2: setupMatch[2] });
      }
    }
    expect(libraryQuestions.length).toBeGreaterThan(0);
    // Any library question whose setup does NOT use magazines must not fall
    // back to the old "books and magazines" closing sentence.
    const nonMagazine = libraryQuestions.filter(
      ({ type1, type2 }) => type1 !== 'fiction books' || type2 !== 'magazines'
    );
    const mismatchedClosings = nonMagazine.filter(({ question }) =>
      /How many books and magazines do they have altogether\?/.test(question)
    );
    expect(mismatchedClosings).toEqual([]);
    // The closing sentence should mention the actual types for every library
    // question.
    const closingMismatches = libraryQuestions.filter(({ question, type1, type2 }) => {
      const closeRegex = new RegExp(`How many ${type1} and ${type2} do they have altogether\\?`);
      return !closeRegex.test(question);
    });
    expect(closingMismatches).toEqual([]);
  });
});

describe('G4 base-ten: place-value question renders large numbers with commas', () => {
  // Regression: `generatePlaceValueQuestion` interpolated `${number}` raw, so
  // a 7-digit number rendered as "1234567" — every other generator in this
  // file uses `addCommas()` for readability. A 3rd/4th grader shouldn't have
  // to count digits by hand to answer a place-value question.
  it('any 4+ digit number in the question text uses comma separators', () => {
    const difficulties = [0.3, 0.5, 0.7, 1.0];
    // Collect violations instead of asserting inside the loop, so the test
    // cannot quietly pass by never drawing a 4-digit number.
    const badlyGrouped = [];
    let longNumbersSeen = 0;
    for (const d of difficulties) {
      for (let i = 0; i < 100; i += 1) {
        const q = generatePlaceValueQuestion(d);
        const numMatch = q.question.match(/In the number ([\d,]+),/);
        expect(numMatch).not.toBeNull();
        const numStr = numMatch[1];
        const digitCount = numStr.replace(/,/g, '').length;
        if (digitCount < 4) continue;
        longNumbersSeen += 1;
        // Commas must be present and grouped in threes from the right.
        if (!/^\d{1,3}(,\d{3})+$/.test(numStr)) badlyGrouped.push(numStr);
      }
    }
    expect(badlyGrouped).toEqual([]);
    expect(longNumbersSeen).toBeGreaterThan(0);
  });

  it('distractors are drawn from places that appear in the number, not just the top of the positions list', () => {
    // Regression: the old `potentialDistractors` was
    // `positions.filter(p => p !== correctPosition).slice(0, 3)`, which always
    // took the leftmost three (millions, hundred thousands, ten thousands)
    // for any number. For a 3-digit number like 345 the student saw
    // {hundreds, millions, hundred thousands, ten thousands} and could rule
    // out three options without doing any place-value reasoning. The fix
    // narrows distractors to the places that actually appear in the number,
    // padding from the next larger places only if needed to reach 4 options.
    const positions = ['millions', 'hundred thousands', 'ten thousands', 'thousands', 'hundreds', 'tens', 'ones'];
    const trivialThreeDigitFloods = [];
    for (let i = 0; i < 400; i += 1) {
      // Difficulty 0 → always 3 digits (per the generator's `numDigits` formula).
      const q = generatePlaceValueQuestion(0);
      const numMatch = q.question.match(/In the number ([\d,]+),/);
      const digitCount = numMatch[1].replace(/,/g, '').length;
      expect(digitCount).toBe(3);
      // Every option must come from the positions vocabulary and remain unique.
      for (const opt of q.options) expect(positions).toContain(opt);
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.options).toContain(q.correctAnswer);
      // The three in-number places are hundreds/tens/ones. At least ONE of
      // the three distractors must be among those three places. In the old
      // code it was 0 of 3 for every single 3-digit draw.
      const inNumberPlaces = new Set(['hundreds', 'tens', 'ones']);
      const distractors = q.options.filter((opt) => opt !== q.correctAnswer);
      const inNumberDistractors = distractors.filter((d) => inNumberPlaces.has(d));
      if (inNumberDistractors.length === 0) trivialThreeDigitFloods.push(q);
    }
    expect(trivialThreeDigitFloods).toEqual([]);
  });
});

describe('G4 base-ten: decimal expanded form — no distractor evaluates to the correct number', () => {
  // Regression: Mistake 2 swapped two adjacent summands of the expanded form
  // (e.g. "40 + 7 + 0.6 + 0.02" → "40 + 7 + 0.02 + 0.6"). Addition is
  // commutative, so both expressions evaluated to the same number — a student
  // who verified them arithmetically had no way to distinguish the "correct"
  // answer from the distractor. Every distractor must now sum to a value
  // different from the correct answer.
  const evaluateExpandedForm = (expr) =>
    expr
      .split('+')
      .map((piece) => parseFloat(piece.trim()))
      .reduce((sum, v) => sum + v, 0);

  it('every distractor evaluates to a different number than the correct answer', () => {
    const difficulties = [0.4, 0.5, 0.7, 0.9, 1.0];
    let seen = 0;
    for (const d of difficulties) {
      for (let i = 0; i < 300; i += 1) {
        const q = generateDecimalExpandedFormQuestion(d);
        const correctValue = evaluateExpandedForm(q.correctAnswer);
        for (const opt of q.options) {
          if (opt === q.correctAnswer) continue;
          const optValue = evaluateExpandedForm(opt);
          // Compare as fixed-precision strings to avoid float artefacts.
          expect(optValue.toFixed(4)).not.toBe(correctValue.toFixed(4));
          seen += 1;
        }
        expect(q.options).toContain(q.correctAnswer);
        expect(new Set(q.options).size).toBe(q.options.length);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('G4 base-ten: decimal place-relationship always ships 4 unique options', () => {
  // Regression: `numOptions = Math.max(2, Math.min(4, uniqueDistractors.length + 1))`
  // silently shipped a 2- or 3-option MC when distractors collided with the
  // correct ratio — most reliably at ratio=10 with digit=1 (potentialDistractors
  // reduce to {100, 1, 1} → only 2 unique). Widening the pool with additional
  // plausible ratios guarantees a full 4-option question.
  it('every drawn question has 4 unique options including the correct answer', () => {
    const difficulties = [0.6, 0.7, 0.8, 0.9, 1.0];
    let seen = 0;
    for (const d of difficulties) {
      for (let i = 0; i < 400; i += 1) {
        const q = generateDecimalPlaceRelationshipQuestion(d);
        seen += 1;
        expect(q.options.length).toBe(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.options).toContain(q.correctAnswer);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('G4 base-ten: decimal place-relationship exercises more than just ratio=10', () => {
  // Regression: the old branching forced `lowerIdx = higherIdx + 1` for
  // difficulty < 0.8, so the ratio was ALWAYS 10 at low/mid difficulty — a
  // student could type "10" and ace every question without reading the stem.
  // The full standard (4.NBT.A.1: ×10, ×100, ×1000) must be reachable at
  // the higher difficulty bands.
  it('across higher-difficulty draws, the correct ratio is not uniformly 10', () => {
    const ratios = new Set();
    for (let i = 0; i < 600; i += 1) {
      // Sample from the top difficulty tier where ×1000 should appear.
      const q = generateDecimalPlaceRelationshipQuestion(0.9);
      ratios.add(q.correctAnswer);
    }
    // At difficulty 0.9, all three ratios should be reachable.
    expect(ratios.has('10')).toBe(true);
    expect(ratios.has('100')).toBe(true);
    expect(ratios.has('1000')).toBe(true);
  });

  it('across mid-difficulty draws, the correct ratio is not always 10', () => {
    const ratios = new Set();
    for (let i = 0; i < 400; i += 1) {
      const q = generateDecimalPlaceRelationshipQuestion(0.5);
      ratios.add(q.correctAnswer);
    }
    // At difficulty 0.5, ×10 and ×100 should both be reachable.
    expect(ratios.has('10')).toBe(true);
    expect(ratios.has('100')).toBe(true);
  });
});

describe('G4 base-ten: multi-digit division always ships 4 unique options', () => {
  // Regression: the old distractor pool was
  //   [quotient + divisor, quotient - divisor, quotient + 10, quotient - 10, divisor]
  // When `divisor === 10` the first four entries collapsed to only two unique
  // values (quotient ± 10), and the fifth (`divisor`) is a weak "confused
  // what's being asked" option. The result was a 3-option MC. The widened
  // pool adds +/-2·divisor and a swap-digits distractor so a full 4-option
  // MC renders at every difficulty.
  it('every drawn question has 4 unique options including the correct answer', () => {
    const difficulties = [0.0, 0.3, 0.5, 0.7, 1.0];
    let seen = 0;
    for (const d of difficulties) {
      for (let i = 0; i < 400; i += 1) {
        const q = generateMultiDigitDivisionQuestion(d);
        seen += 1;
        expect(Array.isArray(q.options)).toBe(true);
        expect(q.options.length).toBe(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.options).toContain(q.correctAnswer);
        for (const opt of q.options) {
          const value = Number(opt);
          expect(Number.isFinite(value)).toBe(true);
          expect(value).toBeGreaterThan(0);
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('G4 base-ten: multi-digit arithmetic never emits non-positive options', () => {
  // Regression: `generateMultiDigitArithmeticQuestion` built distractors as
  // `answer + 100`, `answer - 100`, ... without a positivity filter, so a
  // subtraction whose result is small (e.g. 1000 − 999 = 1) could ship "-99"
  // as one of the choices. Every option must be a positive number.
  it('every option parses as a positive integer', () => {
    const difficulties = [0.4, 0.5, 0.7, 1.0];
    for (const d of difficulties) {
      for (let i = 0; i < 400; i += 1) {
        // Force a small-difference subtraction path by letting the generator
        // run its own subtractions randomly.
        const q = generateMultiDigitArithmeticQuestion(d, 'subtraction');
        for (const opt of q.options) {
          const value = Number(opt);
          expect(Number.isFinite(value)).toBe(true);
          expect(value).toBeGreaterThan(0);
        }
        expect(q.options).toContain(q.correctAnswer);
      }
    }
  });
});
