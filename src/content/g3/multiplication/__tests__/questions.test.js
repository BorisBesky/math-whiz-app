import fs from 'fs';
import path from 'path';
import multiplicationQuestions, {
  generateFactFamilyQuestion,
  generateQuestion,
  generateSkipCountingQuestion,
} from '../questions.js';
import manifest from '../manifest.json';

describe('G3 multiplication basic MC: distractors are always four unique options', () => {
  // The old generator picked a random offset in [1..5] for one distractor. If
  // that offset happened to equal m1 (m1 ∈ [2..5] at typical difficulties),
  // the "mAnswer + m1" and "m1 * (m2 + 1)" distractors collided and
  // generateUniqueOptions silently shipped a 3-option MC.
  it('every drawn basic-multiplication question has 4 unique options including the correct answer', () => {
    let seenBasic = 0;
    for (let i = 0; i < 500; i += 1) {
      const difficulty = (i % 5) / 4;
      const q = generateQuestion(difficulty, ['basic multiplication']);
      if (!q) continue;
      seenBasic += 1;
      expect(q.options.length).toBe(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.correctAnswer);
    }
    expect(seenBasic).toBeGreaterThan(0);
  });
});

describe('G3 multiplication skip counting: distractors are always four unique options', () => {
  // The original 3-distractor pool `[result + factor, result - factor,
  // factor + count]` collapsed to 3 unique wrong answers when `factor + count`
  // equaled `result - factor` (e.g., factor=2, count=4 → both are 6) or when
  // it equaled `result + factor` (factor=1, count=2 → both are 3). In either
  // case the student would see a 3-option MC. The pool was widened with
  // adjacent products and off-by-ones so at least 3 distinct wrong answers
  // survive.
  it('every drawn skip-counting question has 4 unique options including the correct answer', () => {
    let seen = 0;
    for (let i = 0; i < 800; i += 1) {
      const q = generateSkipCountingQuestion();
      seen += 1;
      expect(q.options.length).toBe(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.correctAnswer);
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('G3 multiplication Explanation: covers every declared subtopic', () => {
  const explanationSrc = fs.readFileSync(
    path.join(__dirname, '..', 'Explanation.js'),
    'utf8'
  );

  it('includes a Fact Families section (division questions are asked under this subtopic)', () => {
    // The fact-families generator asks division questions (12 ÷ 4 = ?).
    // Without an explicit fact-families section students hit those cold.
    expect(explanationSrc).toMatch(/Fact Famil/i);
  });
});

describe('G3 multiplication: every question generator emits a subtopic that the manifest declares', () => {
  // The manifest is the source of truth for which subtopics a topic advertises;
  // AI prompts, portal subtopic pickers, and analytics all read it. An emitted
  // subtopic that isn't in the manifest silently escapes those systems.
  it('every generator in the module\'s default export produces a manifest subtopic', () => {
    const declared = new Set(manifest.subtopics.map((s) => s.toLowerCase()));
    for (const [name, gen] of Object.entries(multiplicationQuestions)) {
      if (typeof gen !== 'function') continue;
      if (name === 'generateQuestion') continue;
      // Every generator is deterministic on its own random seed, so a few
      // rolls exercise its full subtopic domain — all current generators
      // emit exactly one subtopic each.
      for (let i = 0; i < 25; i += 1) {
        const q = gen(0.5);
        if (!q || !q.subtopic) continue;
        expect(declared).toContain(q.subtopic.toLowerCase());
      }
    }
  });
});

describe('G3 multiplication: default export only contains functions that actually ship', () => {
  // Regression for the dead `generateFillInTheBlanksQuestion` that was defined
  // and re-exported in the default object but never wired into
  // subtopicToGenerator — so no "fill in the blanks" multiplication question
  // ever reached a student. The default export should list only generators
  // that are either called by `generateQuestion` OR imported externally.
  it('every exported generator corresponds to a registered subtopic', () => {
    const declared = new Set(manifest.subtopics.map((s) => s.toLowerCase()));
    for (const [name, gen] of Object.entries(multiplicationQuestions)) {
      if (typeof gen !== 'function') continue;
      if (name === 'generateQuestion') continue;
      const q = gen(0.5);
      if (!q || !q.subtopic) continue;
      // Each exported generator must emit a subtopic the manifest declares;
      // otherwise it is unreachable from the quiz pipeline AND off the radar
      // of Focus restrictions / analytics.
      expect(declared).toContain(q.subtopic.toLowerCase());
    }
  });

  it('generateQuestion can reach every manifest subtopic under unrestricted draws', () => {
    const seen = new Set();
    for (let i = 0; i < 600; i += 1) {
      const q = generateQuestion(Math.random(), null);
      if (q?.subtopic) seen.add(q.subtopic.toLowerCase());
    }
    for (const sub of manifest.subtopics) {
      expect(seen).toContain(sub.toLowerCase());
    }
  });
});

describe('G3 multiplication basic: produces varied questions at the lowest difficulty', () => {
  // Regression: at difficulty=0 the old formula collapsed both factor ranges
  // to [2, 2], so the beginner saw literally "2 × 2 = ?" every time until the
  // adaptive engine raised the difficulty — and once the question was
  // retired by the mastery guard, the generator had nothing left to emit.
  // Guarantee a minimum spread so beginners see real variety.
  it('emits at least 10 distinct products at difficulty=0', () => {
    const seen = new Set();
    for (let i = 0; i < 400; i += 1) {
      const q = generateQuestion(0, ['basic multiplication']);
      if (q?.question) seen.add(q.question);
    }
    expect(seen.size).toBeGreaterThanOrEqual(10);
  });

  it('emits at least 10 distinct products at difficulty=0.1', () => {
    const seen = new Set();
    for (let i = 0; i < 400; i += 1) {
      const q = generateQuestion(0.1, ['basic multiplication']);
      if (q?.question) seen.add(q.question);
    }
    expect(seen.size).toBeGreaterThanOrEqual(10);
  });
});

describe('G3 multiplication: fact family commutative variant is not self-answering', () => {
  // The previous commutative stem was "If A × B = P, what is B × A?" with the
  // product P printed right there — a student could copy the number without
  // applying the commutative property. The new stem states the identity
  // without revealing the product so the student still has to compute it.
  it('never prints the product the student is being asked for', () => {
    let commutativeSeen = 0;
    for (let i = 0; i < 500; i += 1) {
      const q = generateFactFamilyQuestion();
      // Only the commutative branch mentions "the same answer".
      const commutativeMatch = q.question.match(
        /^(\d+) × (\d+) and (\d+) × (\d+) have the same answer\. What is that answer\?$/
      );
      if (!commutativeMatch) continue;
      commutativeSeen += 1;
      const [, a, b, c, d] = commutativeMatch;
      // The two factors must differ (or the identity is the trivial 4×4=4×4).
      expect(a).not.toBe(b);
      // The stem presents a × b and b × a (both orderings of the same pair).
      expect(new Set([a, b])).toEqual(new Set([c, d]));
      // The stem must not include the product (the self-answering regression).
      const product = Number(a) * Number(b);
      expect(q.question).not.toContain(String(product));
      // And the correct answer IS that product.
      expect(q.correctAnswer).toBe(String(product));
      [a, b, c, d].forEach((n) => {
        expect(Number(n)).toBeGreaterThanOrEqual(2);
        expect(Number(n)).toBeLessThanOrEqual(9);
      });
    }
    // The generator picks the commutative branch ~1/3 of the time, so we
    // should have hit it many times in 500 iterations.
    expect(commutativeSeen).toBeGreaterThan(0);
  });
});
