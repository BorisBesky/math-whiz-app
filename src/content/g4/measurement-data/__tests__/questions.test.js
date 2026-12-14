import {
  generateLengthConversionQuestion,
  generateWeightCapacityConversionQuestion,
  generateTimeConversionQuestion,
  generateClockReadingQuestion,
  generateAreaPerimeterQuestion,
  generateDataInterpretationQuestion,
  generateLinePlotQuestion,
} from '../questions.js';

// Mock the clock SVG generator so the tests don't depend on its output.
jest.mock('../../../../utils/clockGenerator.js', () => ({
  generateClockSVG: jest.fn(() => '<svg/>'),
}));

describe('generateLengthConversionQuestion hint singularization', () => {
  it('never produces the "fee" typo in the hint when converting from "feet"', () => {
    // Many iterations to make sure we hit every conversion in the list.
    for (let i = 0; i < 200; i += 1) {
      const q = generateLengthConversionQuestion();
      expect(q.hint).not.toMatch(/\b1 fee\b/);
      // Should never display a bare plural form right after "1 ".
      expect(q.hint).not.toMatch(/\b1 (feet|yards|miles|meters|kilometers)\b/);
    }
  });

  it('uses "foot" (not "fee") in the hint when converting from feet', () => {
    const feetQuestionHints = [];
    for (let i = 0; i < 500 && feetQuestionHints.length === 0; i += 1) {
      const q = generateLengthConversionQuestion();
      if (q.question.includes(' feet?')) {
        feetQuestionHints.push(q.hint);
      }
    }
    expect(feetQuestionHints.length).toBeGreaterThan(0);
    expect(feetQuestionHints[0]).toContain('1 foot');
  });
});

describe('generateWeightCapacityConversionQuestion hint singularization', () => {
  it('never produces a bare plural right after "1 " in the hint', () => {
    for (let i = 0; i < 200; i += 1) {
      const q = generateWeightCapacityConversionQuestion();
      expect(q.hint).not.toMatch(/\b1 (pounds|tons|gallons|quarts|pints|kilograms|liters)\b/);
    }
  });

  it('always ships 4 unique options — even for the factor-2 quart→pint and pint→cup pairs', () => {
    // Regression: for the factor-2 conversions the `Math.floor(wcConverted / 2)`
    // distractor collapsed onto the "forgot to multiply" distractor
    // (`wcAmount`), silently shipping a 3-option MC. Widen the pool and swap
    // in a distinct distractor when factor === 2 so the option count stays 4.
    let factor2Count = 0;
    for (let i = 0; i < 800; i += 1) {
      const q = generateWeightCapacityConversionQuestion();
      expect(q.options.length).toBe(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.correctAnswer);
      if (/pints|cups/.test(q.correctAnswer)) factor2Count += 1;
    }
    // Make sure we actually hit the factor-2 path many times.
    expect(factor2Count).toBeGreaterThan(50);
  });
});

describe('generateTimeConversionQuestion hint singularization', () => {
  it('never produces a bare plural right after "1 " in the hint', () => {
    for (let i = 0; i < 200; i += 1) {
      const q = generateTimeConversionQuestion();
      expect(q.hint).not.toMatch(/\b1 (hours|minutes|days|weeks|years)\b/);
    }
  });
});

describe('generateClockReadingQuestion swapped-hands distractor', () => {
  // Pick an option that swaps the hour and minute hands. The minute hand
  // pointing at clock-face position N (i.e. minutes = N * 5) should be read
  // as N hours when treated as the hour hand. The hour hand pointing at
  // position 12 (top of clock) corresponds to 0 minutes, not 60.
  function expectedSwappedTime(hours, minutes) {
    const swappedMinutes = (hours % 12) * 5;
    const raw = Math.floor(minutes / 5);
    const swappedHours = raw === 0 ? 12 : raw;
    return `${swappedHours}:${swappedMinutes.toString().padStart(2, '0')}`;
  }

  it('does not produce the off-by-one "7:15" distractor for 3:30', () => {
    // Force time to 3:30 via difficulty = 0 (easy times list contains [3, 30]).
    expect(expectedSwappedTime(3, 30)).toBe('6:15');

    const optionsFor330 = [];
    for (let i = 0; i < 1000 && optionsFor330.length < 30; i += 1) {
      const q = generateClockReadingQuestion(0);
      if (q.correctAnswer === '3:30') {
        optionsFor330.push(q.options);
      }
    }
    expect(optionsFor330.length).toBeGreaterThan(0);
    // The old code produced "7:15". With the fix, "7:15" should never appear.
    const allOptions = optionsFor330.flat();
    expect(allOptions).not.toContain('7:15');
    // And at least one of those questions should include the corrected swap.
    expect(allOptions).toContain('6:15');
  });

  it('treats minutes=0 (minute hand at 12) as a swapped hour of 12, not 1', () => {
    const onHourSamples = [];
    for (let i = 0; i < 1000 && onHourSamples.length < 40; i += 1) {
      const q = generateClockReadingQuestion(0);
      const match = q.correctAnswer.match(/^(\d{1,2}):00$/);
      if (!match) continue;
      const hour = Number(match[1]);
      // Skip hour=1: the buggy "1:HH" form would collide with the legitimate
      // "off by 5 minutes" distractor ("1:05") for 1:00, making a false positive.
      if (hour === 1) continue;
      onHourSamples.push({ hour, options: q.options });
    }
    expect(onHourSamples.length).toBeGreaterThan(0);
    // The buggy "1:HH" form should not appear as an option for any
    // on-the-hour time (the new code maps "0" to "12").
    const buggyOptionsFound = onHourSamples
      .map(({ hour, options }) => {
        const wrongOldSwap = `1:${(hour * 5).toString().padStart(2, '0')}`;
        return options.includes(wrongOldSwap) ? `${hour}:00 produced ${wrongOldSwap}` : null;
      })
      .filter(Boolean);
    expect(buggyOptionsFound).toEqual([]);
    // The new swap form ("12:HH") should appear for at least one on-the-hour
    // time across the sampled questions. The clock-face position N for the
    // hour hand is (hour % 12), so for hour=12 that's 0 minutes, not 60.
    const newSwapFound = onHourSamples.some(({ hour, options }) => (
      options.includes(`12:${((hour % 12) * 5).toString().padStart(2, '0')}`)
    ));
    expect(newSwapFound).toBe(true);
  });

  it('never produces a distractor with minutes >= 60', () => {
    // Across all difficulties and many samples, no distractor should ever
    // display an invalid time like "12:60" or "1:60" — that's a sign the
    // hour-hand position is being mapped to minutes without modding by 12.
    const difficulties = [0, 0.3, 0.5, 0.7, 1];
    for (const difficulty of difficulties) {
      for (let i = 0; i < 500; i += 1) {
        const q = generateClockReadingQuestion(difficulty);
        for (const option of q.options) {
          const m = option.match(/^\d{1,2}:(\d{2})$/);
          expect(m).not.toBeNull();
          const mins = Number(m[1]);
          expect(mins).toBeLessThan(60);
        }
      }
    }
  });
});

describe('generateAreaPerimeterQuestion: avoids l*w === 2*(l+w) collision', () => {
  // When length × width === 2 × (length + width) (e.g., 4×4 area=perim=16,
  // 6×3 area=perim=18), the "swap-the-formula" distractor collapses into the
  // correct answer and the option count drops below 4 after dedupe.
  it('always has the correct answer present exactly once and at least 3 unique options', () => {
    for (let i = 0; i < 500; i += 1) {
      const q = generateAreaPerimeterQuestion(0.5);
      expect(q.options).toContain(q.correctAnswer);
      const correctOccurrences = q.options.filter((o) => o === q.correctAnswer).length;
      expect(correctOccurrences).toBe(1);
      // Options must be unique.
      expect(new Set(q.options).size).toBe(q.options.length);
      // Verify the rectangle dimensions don't fall into the degenerate case.
      const dimsMatch = q.question.match(/length of (\d+) units and a width of (\d+) units/);
      expect(dimsMatch).not.toBeNull();
      const [, lengthStr, widthStr] = dimsMatch;
      const l = Number(lengthStr);
      const w = Number(widthStr);
      expect(l * w).not.toBe(2 * (l + w));
    }
  });
});

describe('generateDataInterpretationQuestion "how many more" distractor', () => {
  // The "how many more" branch built its 4th distractor as
  // (highest - lowest) - 2. When the randomly-sampled highest and lowest
  // values were close (e.g. 17 and 16), this produced a negative number and
  // students saw "-1" as an answer choice on a "how many more" question,
  // which is meaningless.
  it('never surfaces zero or negative option values on the "how many more" question', () => {
    let howManyMoreSeen = 0;
    for (let i = 0; i < 1000 && howManyMoreSeen < 200; i += 1) {
      const q = generateDataInterpretationQuestion(0.5);
      if (!q.question.includes('How many more ')) continue;
      howManyMoreSeen += 1;
      for (const opt of q.options) {
        // Every option should parse to a positive integer.
        expect(opt).toMatch(/^\d+$/);
        expect(Number(opt)).toBeGreaterThanOrEqual(1);
      }
    }
    // Sanity check that we actually exercised the branch.
    expect(howManyMoreSeen).toBeGreaterThan(0);
  });
});

describe('generateDataInterpretationQuestion chart data', () => {
  // The four bar values are sampled from overlapping ranges, so they can tie.
  // A tie for first made "which fruit was sold the most" ambiguous (every
  // category is an answer option, so two of them were correct), and four tied
  // bars made "How many more X than Y?" answer 0. Both were rare enough to
  // show up as an intermittent CI failure rather than a reproducible one, so
  // these assert the invariant directly off the rendered chart.
  const readChart = (question) =>
    [...question.matchAll(/^(\w+): (\d+)$/gm)].map(([, category, value]) => ({
      category,
      value: Number(value),
    }));

  it('always has a single clear leader', () => {
    for (let i = 0; i < 3000; i += 1) {
      const q = generateDataInterpretationQuestion(0.5);
      const chart = readChart(q.question);
      expect(chart).toHaveLength(4);
      const values = chart.map((row) => row.value);
      const highest = Math.max(...values);
      expect(values.filter((value) => value === highest)).toHaveLength(1);
      // A unique leader also means the gap to the smallest bar is positive.
      expect(highest).toBeGreaterThan(Math.min(...values));
    }
  });

  it('answers "sold the most" with the category that really is highest', () => {
    let seen = 0;
    for (let i = 0; i < 3000 && seen < 200; i += 1) {
      const q = generateDataInterpretationQuestion(0.5);
      if (!q.question.includes('sold the most')) continue;
      seen += 1;
      const chart = readChart(q.question);
      const highest = Math.max(...chart.map((row) => row.value));
      const winners = chart.filter((row) => row.value === highest);
      expect(winners).toHaveLength(1);
      expect(q.correctAnswer).toBe(winners[0].category);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('never claims "according to the chart" because the stem has no chart image', () => {
    // Regression: the "sold the most" variant said "According to the chart"
    // even though the stem only renders a plain text category/value list.
    // Students who looked for a chart that wasn't there were confused.
    // The wording should refer to the data, not an absent chart.
    let seen = 0;
    for (let i = 0; i < 3000 && seen < 200; i += 1) {
      const q = generateDataInterpretationQuestion(0.5);
      if (!q.question.includes('sold the most')) continue;
      seen += 1;
      expect(q.question).not.toMatch(/according to the chart/i);
      expect(q.question).toMatch(/according to the data/i);
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('generateLinePlotQuestion multiple-choice options', () => {
  // Every line-plot question is multiple choice with a fixed answer domain
  // (fraction values that ARE on the plot, or whole-number counts). If the
  // distractor pool collapses onto the correct answer the student sees only
  // 2 or 3 choices — a silent coin-flip regression. Bug caught in the wild
  // when the plot uses only 3 distinct fraction values: the mostCommon /
  // leastCommon variants had 2 valid distractors, so the shipped MC was
  // 3-option. This test wraps many draws so we exercise every variant at
  // every difficulty.
  it('always ships 4 distinct multiple-choice options', () => {
    const seenTypes = new Set();
    for (let i = 0; i < 1500; i += 1) {
      const difficulty = (i % 5) / 4; // 0, 0.25, 0.5, 0.75, 1
      const q = generateLinePlotQuestion(difficulty);
      // The four question variants share the same subtopic string, so
      // distinguish them by their question text prefix.
      if (q.question.includes('appears most frequently')) seenTypes.add('mostCommon');
      else if (q.question.includes('appears least frequently')) seenTypes.add('leastCommon');
      else if (q.question.includes('How many data points are at')) seenTypes.add('count');
      else if (q.question.includes('How many total measurements')) seenTypes.add('howMany');

      expect(Array.isArray(q.options)).toBe(true);
      expect(q.options.length).toBe(4);
      const unique = new Set(q.options.map((o) => String(o)));
      expect(unique.size).toBe(4);
      expect(unique.has(String(q.correctAnswer))).toBe(true);
    }
    // Coverage sanity: every variant should surface in 1500 draws.
    expect(seenTypes.size).toBe(4);
  });
});

