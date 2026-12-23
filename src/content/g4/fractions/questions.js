// Question generation for 4th Grade Fractions topic
import { QUESTION_TYPES } from '../../../constants/topics.js';
import { generateUniqueOptions, shuffle } from '../../../utils/question-helpers.js';

// Helper functions
function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Greatest Common Divisor function
function gcd(a, b) {
  while (b !== 0) {
    const temp = b;
    b = a % b;
    a = temp;
  }
  return a;
}

// Simplify fraction function
function simplifyFraction(numerator, denominator) {
    if (denominator === 0) return 'undefined';
  const divisor = gcd(Math.abs(numerator), Math.abs(denominator));
  const simplifiedNum = numerator / divisor;
  const simplifiedDen = denominator / divisor;
  
  // Return as string format
  if (simplifiedDen === 1) {
    return simplifiedNum.toString();
  }
  return `${simplifiedNum}/${simplifiedDen}`;
}

/**
 * Generates a random Fractions question for 4th grade
 * @param {number} difficulty - Difficulty level from 0 to 1 (0=easiest, 1=hardest)
 * @param {string[]} allowedSubtopics - Optional array of allowed subtopic names. If provided, only questions from these subtopics will be generated.
 * @returns {Object} Question object with question, options, correctAnswer, hint, standard, etc.
 */
export function generateQuestion(difficulty = 0.5, allowedSubtopics = null) {
  // Map subtopic names to generators
  const subtopicToGenerator = {
    'equivalent fractions': { generator: generateEquivalentFractionsQuestion, minDifficulty: 0.0, maxDifficulty: 1.0 },
    'addition': { generator: generateFractionAdditionQuestion, minDifficulty: 0.3, maxDifficulty: 1.0 },
    'subtraction': { generator: generateFractionSubtractionQuestion, minDifficulty: 0.4, maxDifficulty: 1.0 },
    'comparison': { generator: generateFractionComparisonQuestion, minDifficulty: 0.5, maxDifficulty: 1.0 },
    'decimal notation': { generator: generateDecimalNotationQuestion, minDifficulty: 0.6, maxDifficulty: 1.0 },
    'decimal operations': { generator: generateDecimalOperationsQuestion, minDifficulty: 0.4, maxDifficulty: 1.0 },
    'multiplication': { generator: generateFractionMultiplicationQuestion, minDifficulty: 0.4, maxDifficulty: 1.0 },
    'mixed numbers': { generator: generateMixedNumbersQuestion, minDifficulty: 0.5, maxDifficulty: 1.0 },
    'decimal number line': { generator: generateDecimalNumberLineQuestion, minDifficulty: 0.6, maxDifficulty: 1.0 },
  };
  
  // Normalize subtopic names for comparison
  const normalize = (str) => str.toLowerCase().trim();
  
  // If allowed subtopics are specified, filter to only those generators
  let questionTypes;
  if (allowedSubtopics && allowedSubtopics.length > 0) {
    const normalizedAllowed = allowedSubtopics.map(normalize);
    questionTypes = Object.entries(subtopicToGenerator)
      .filter(([subtopic]) => normalizedAllowed.includes(normalize(subtopic)))
      .map(([_, config]) => config);
  } else {
    // Default: all question types
    questionTypes = Object.values(subtopicToGenerator);
  }
  
  // Filter available questions based on difficulty
  const available = questionTypes.filter(
    q => difficulty >= q.minDifficulty && difficulty <= q.maxDifficulty
  );

  // If no questions available for this difficulty, use all question types (relax difficulty constraint)
  const candidates = available.length > 0 ? available : questionTypes;

  // If still no valid question types, return null
  if (candidates.length === 0) {
    console.warn('[generateQuestion] No valid question types found for allowed subtopics:', allowedSubtopics);
    return null;
  }
  // Randomly select from available types
  const selected = candidates[getRandomInt(0, candidates.length - 1)];
  return selected.generator(difficulty);
}

// Additional specialized question generators
/**
 * Generates an equivalent fractions question
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateEquivalentFractionsQuestion(difficulty = 0.5) {
  // Scale numerator/denominator ranges and multiplier by difficulty
  const maxNumerator = Math.max(3, Math.min(8, 3 + Math.floor(difficulty * 5)));
  const numerator = getRandomInt(1, maxNumerator);
  const denominator = getRandomInt(numerator + 1, 10 + Math.floor(difficulty * 5));
  const multiplier = getRandomInt(2, 4 + Math.floor(difficulty * 4));
  
  const equivNum = numerator * multiplier;
  const equivDen = denominator * multiplier;
  const correctAnswer = `${equivNum}/${equivDen}`;
  const potentialDistractors = [
      `${numerator + 1}/${denominator}`,
      `${numerator}/${denominator + 1}`,
      `${equivNum + 1}/${equivDen}`,
  ];

  return {
    question: `Which fraction is equivalent to ${numerator}/${denominator}?`,
    correctAnswer: correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: "To find equivalent fractions, multiply both the numerator and denominator by the same number.",
    standard: "4.NF.A.1",
    concept: "Fractions 4th",
    grade: "G4",
    subtopic: "equivalent fractions",
    difficultyRange: { min: 0.0, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a fraction addition question
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateFractionAdditionQuestion(difficulty = 0.5) {
  // Scale denominator range by difficulty
  const minDenom = 4 + Math.floor(difficulty * 2);
  const maxDenom = 8 + Math.floor(difficulty * 8);
  const denominator = getRandomInt(minDenom, maxDenom);
  const denominator2 = getRandomInt(minDenom, maxDenom);
  const common_denominator = denominator * denominator2;
  const num1 = getRandomInt(1, Math.floor(denominator / 2));
  const num2 = getRandomInt(1, Math.floor(denominator2 / 2));

  const sum = num1 * denominator2 + num2 * denominator;
  const simplifiedAnswer = simplifyFraction(sum, common_denominator);
  // Every distractor passes through simplifyFraction so the student can't
  // single out the correct answer by format alone: previously the correct
  // answer was simplified while distractors stayed unsimplified (e.g.
  // "26/60"), giving away which option was the right one. These misconception
  // sources collapse to the correct answer sometimes, so the Set-dedup below
  // ensures we only ship distinct options.
  const rawDistractors = [
      // "Add straight across" — add tops AND bottoms (classic error).
      simplifyFraction(num1 + num2, denominator + denominator2),
      // Off-by-one on the un-simplified numerator.
      simplifyFraction(sum + 1, common_denominator),
      // Off-by-one on the un-simplified denominator.
      simplifyFraction(sum, common_denominator + 1),
      // Kept only the first numerator over the common denominator.
      simplifyFraction(num1 * denominator2, common_denominator),
      // Forgot the second term entirely.
      simplifyFraction(num1, denominator),
  ];
  const seen = new Set([simplifiedAnswer]);
  const potentialDistractors = [];
  for (const candidate of rawDistractors) {
    if (!seen.has(candidate)) {
      seen.add(candidate);
      potentialDistractors.push(candidate);
    }
  }

  return {
    question: `What is ${num1}/${denominator} + ${num2}/${denominator2}?`,
    correctAnswer: simplifiedAnswer,
    options: shuffle(generateUniqueOptions(simplifiedAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: "To add fractions with different denominators, you first need to find a common denominator! When adding fractions with the same denominator, add the numerators and keep the denominator the same.",
    standard: "4.NF.B.3.a",
    concept: "Fractions 4th",
    grade: "G4",
    subtopic: "addition",
    difficultyRange: { min: 0.3, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a fraction subtraction question
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateFractionSubtractionQuestion(difficulty = 0.5) {
  // Scale denominator range by difficulty
  const minDenom = 4 + Math.floor(difficulty * 2);
  const maxDenom = 8 + Math.floor(difficulty * 10);
  let denominator = getRandomInt(minDenom, maxDenom);
  let denominator2 = getRandomInt(minDenom, maxDenom);
  // Ensure numerators are less than denominators
  let num1 = getRandomInt(2, denominator - 1);
  let num2 = getRandomInt(2, denominator2 - 1);

  let difference = num1 * denominator2 - num2 * denominator;
  // If the two fractions are equal, the "answer" is 0 and several distractor
  // formulas also evaluate to 0, collapsing the option pool. Nudge num1 by 1
  // (either direction) to guarantee a non-zero difference.
  if (difference === 0) {
    if (num1 + 1 <= denominator - 1) {
      num1 += 1;
    } else if (num1 - 1 >= 2) {
      num1 -= 1;
    } else {
      num2 = Math.max(2, num2 - 1);
    }
    difference = num1 * denominator2 - num2 * denominator;
  }
  if (difference < 0) {
    [num1, num2] = [num2, num1];
    [denominator, denominator2] = [denominator2, denominator];
    difference *= -1;
  }
  const simplifiedAnswer = simplifyFraction(difference, denominator * denominator2);
  // Build a bigger candidate pool of misconception distractors and pick the
  // first three that do NOT collide with the correct answer or each other.
  // Historical bugs:
  //  1) When denominator === denominator2, "subtract straight across" simplifies
  //     to the correct answer (or, in older code, divides by zero → "undefined").
  //  2) When denominator2 is a multiple of denominator (e.g. 5/10 with base 5),
  //     the "subtract numerators & subtract denominators" formula also
  //     simplifies to the correct answer (e.g. 3/5 - 4/10 → distractor 1/5).
  //  3) `simplifyFraction(diff + 1, common)` can coincidentally simplify to
  //     match another distractor when diff+1 shares factors with the common
  //     denominator.
  const common_den = denominator * denominator2;
  const candidateDistractors = [
    // "Add the denominators" misconception — very common student error.
    simplifyFraction(Math.abs(num1 - num2), denominator + denominator2),
    // "Subtract numerators, subtract denominators" — only add when denominators
    // differ (would be undefined otherwise). Kept lower-priority than the
    // "add the denominators" candidate above since it can silently equal the
    // correct answer when one denom is a multiple of the other.
    denominator !== denominator2
      ? simplifyFraction(Math.abs(num1 - num2), Math.abs(denominator - denominator2))
      : null,
    // Off-by-one on the simplified numerator (uses the simplified form so it
    // reads as a plausible near-miss).
    (() => {
      const [an, ad] = simplifiedAnswer.includes('/')
        ? simplifiedAnswer.split('/').map(Number)
        : [Number(simplifiedAnswer), 1];
      return simplifyFraction(an + 1, ad);
    })(),
    // Off-by-one on the un-simplified numerator.
    simplifyFraction(difference + 1, common_den),
    // Off-by-one on the un-simplified denominator.
    simplifyFraction(difference, common_den + 1),
    // "Forgot to find common denominator" — added numerators over d1.
    simplifyFraction(num1 + num2, denominator),
  ];
  const seen = new Set([simplifiedAnswer, 'undefined']);
  const potentialDistractors = [];
  for (const cand of candidateDistractors) {
    if (cand == null || seen.has(cand)) continue;
    potentialDistractors.push(cand);
    seen.add(cand);
    if (potentialDistractors.length === 3) break;
  }

  return {
    question: `What is ${num1}/${denominator} - ${num2}/${denominator2}?`,
    correctAnswer: simplifiedAnswer,
    options: shuffle(generateUniqueOptions(simplifiedAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: "To subtract fractions with different denominators, first find a common denominator. Then subtract the top numbers and keep the common denominator. Simplify if you can.",
    standard: "4.NF.B.3.a",
    concept: "Fractions 4th",
    grade: "G4",
    subtopic: "subtraction",
    difficultyRange: { min: 0.4, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a fraction comparison question
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateFractionComparisonQuestion(difficulty = 0.5) {
  // Scale numerator and denominator ranges by difficulty
  const maxNum = Math.min(10, 4 + Math.floor(difficulty * 6));
  const maxDen = 10 + Math.floor(difficulty * 5);
  let num1 = getRandomInt(1, maxNum);
  let den1 = getRandomInt(num1 + 1, maxDen);
  let num2 = getRandomInt(1, maxNum);
  let den2 = getRandomInt(num2 + 1, maxDen);

  // Ensure the two fractions have genuinely different values. Bumping only
  // num2 (the previous behavior) can land on another equivalent fraction
  // (e.g., 2/4 and 3/6 are both 0.5; bumping num2 to 3 leaves them equal).
  // Re-roll both num2 and den2 until the cross-multiplied values differ.
  let safety = 0;
  while (num1 * den2 === num2 * den1 && safety < 20) {
    num2 = getRandomInt(1, maxNum);
    den2 = getRandomInt(num2 + 1, maxDen);
    safety += 1;
  }

  // If 20 re-rolls still landed on an equivalent fraction, admit the equality
  // instead of silently emitting the wrong correct answer. The old code would
  // compute `decimal1 > decimal2` on two equal values, get FALSE, and ship
  // ">" or "<" as the "correct" answer — marking a student picking "=" wrong
  // on a question whose true answer is "=". Make "=" the correct answer and
  // include it among the options so the student can select it.
  if (num1 * den2 === num2 * den1) {
    const correctAnswer = "=";
    const potentialDistractors = [">", "<"];
    return {
      question: `Compare these fractions: ${num1}/${den1} ___ ${num2}/${den2}`,
      correctAnswer,
      options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
      questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
      hint: "Convert to common denominators, or think about which fraction is closer to 0, 1/2, or 1.",
      standard: "4.NF.A.2",
      concept: "Fractions 4th",
      grade: "G4",
      subtopic: "comparison",
      difficultyRange: { min: 0.5, max: 1.0 },
      suggestedDifficulty: difficulty,
    };
  }

  const decimal1 = num1 / den1;
  const decimal2 = num2 / den2;
  const correctAnswer = decimal1 > decimal2 ? ">" : "<";
  const potentialDistractors = [correctAnswer === ">" ? "<" : ">", "="];

  return {
    question: `Compare these fractions: ${num1}/${den1} ___ ${num2}/${den2}`,
    correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: "Convert to common denominators, or think about which fraction is closer to 0, 1/2, or 1.",
    standard: "4.NF.A.2",
    concept: "Fractions 4th",
    grade: "G4",
    subtopic: "comparison",
    difficultyRange: { min: 0.5, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a decimal notation question
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateDecimalNotationQuestion(difficulty = 0.5) {
  // At higher difficulty, prefer hundredths over tenths
  const isHundredths = difficulty > 0.5 ? Math.random() < 0.7 : Math.random() < 0.4;
  
  if (isHundredths) {
    // Skip multiples of 10 so the answer is genuinely a hundredths value —
    // `10/100 as a decimal` reduces to tenths (0.1) and is a weaker test of
    // the standard than `23/100 → 0.23`.
    const maxNum = Math.floor(20 + difficulty * 79);
    let numerator = getRandomInt(1, maxNum);
    // Bounded re-roll instead of a raw `while` so a pathological random
    // stream can't theoretically spin here. Fallback adds a nudge that
    // guarantees a non-multiple-of-10 within [1, maxNum] (since maxNum ≥ 20,
    // any starting value plus a 1-digit odd offset lands on a non-multiple).
    let hundredthsSafety = 0;
    while (numerator % 10 === 0 && hundredthsSafety < 20) {
      numerator = getRandomInt(1, maxNum);
      hundredthsSafety += 1;
    }
    if (numerator % 10 === 0) {
      numerator = numerator === maxNum ? numerator - 1 : numerator + 1;
    }
    // Use String(number) so we don't ship trailing-zero forms like "0.30"
    // in the correctAnswer text (the check still passes via
    // normalizeNumericAnswer, but the feedback message would read
    // "The correct answer is 0.30" which looks off next to a student's 0.3).
    const decimal = String(numerator / 100);

    return {
      question: `Write ${numerator}/100 as a decimal.`,
      correctAnswer: decimal,
      questionType: QUESTION_TYPES.NUMERIC,
      hint: "Hundredths are written as two decimal places after the decimal point.",
      standard: "4.NF.C.6",
      concept: "Fractions 4th",
      grade: "G4",
      subtopic: "decimal notation",
      difficultyRange: { min: 0.6, max: 1.0 },
      suggestedDifficulty: difficulty,
    };
  } else {
    const numerator = getRandomInt(1, 9);
    const decimal = String(numerator / 10);
    
    return {
      question: `Write ${numerator}/10 as a decimal.`,
      correctAnswer: decimal,
      questionType: QUESTION_TYPES.NUMERIC,
      hint: "Tenths are written as one decimal place after the decimal point.",
      standard: "4.NF.C.6",
      concept: "Fractions 4th",
      grade: "G4",
      subtopic: "decimal notation",
      difficultyRange: { min: 0.6, max: 1.0 },
      suggestedDifficulty: difficulty,
    };
  }
}

/**
 * Generates a fraction multiplication question (multiplying fraction by whole number)
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateFractionMultiplicationQuestion(difficulty = 0.5) {
  // Scale values by difficulty
  const maxDenom = 6 + Math.floor(difficulty * 6);
  const denominator = getRandomInt(2, maxDenom);
  const numerator = getRandomInt(1, denominator - 1);
  const wholeNumber = getRandomInt(2, 4 + Math.floor(difficulty * 4));
  
  const resultNumerator = numerator * wholeNumber;
  const simplifiedResult = simplifyFraction(resultNumerator, denominator);

  // Misconception-based distractors, ordered by pedagogical value. Each is simplified,
  // so several can collapse onto the same value (or onto the correct answer) — e.g. many
  // reduce to n/d. We therefore build the pool defensively: keep only distinct, non-empty
  // values that differ from the correct answer, then guarantee 3 distractors (so the
  // question always renders 4 distinct options) by nudging the numerator outward.
  const candidateDistractors = [
    simplifyFraction(numerator + wholeNumber, denominator),       // added instead of multiplied
    simplifyFraction(resultNumerator, denominator * wholeNumber), // multiplied the denominator too
    simplifyFraction(numerator, denominator),                     // ignored the whole number
    simplifyFraction(resultNumerator + 1, denominator),           // off-by-one high
    simplifyFraction(resultNumerator - 1, denominator),           // off-by-one low
    simplifyFraction(resultNumerator, denominator + 1),           // wrong denominator
  ];

  const seen = new Set([simplifiedResult]);
  const distractors = [];
  for (const candidate of candidateDistractors) {
    if (candidate && candidate !== 'undefined' && !seen.has(candidate)) {
      seen.add(candidate);
      distractors.push(candidate);
    }
  }
  for (let offset = 2; distractors.length < 3 && offset <= 50; offset++) {
    const candidate = simplifyFraction(resultNumerator + offset, denominator);
    if (candidate && !seen.has(candidate)) {
      seen.add(candidate);
      distractors.push(candidate);
    }
  }

  return {
    question: `What is ${wholeNumber} × ${numerator}/${denominator}?`,
    correctAnswer: simplifiedResult,
    options: shuffle(generateUniqueOptions(simplifiedResult, distractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: "To multiply a fraction by a whole number, multiply the numerator by the whole number and keep the same denominator.",
    standard: "4.NF.B.4.a",
    concept: "Fractions 4th",
    grade: "G4",
    subtopic: "multiplication",
    difficultyRange: { min: 0.4, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a mixed numbers question
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateMixedNumbersQuestion(difficulty = 0.5) {
  const questionTypes = ['toImproper', 'toMixed', 'addMixed'];
  const questionType = questionTypes[getRandomInt(0, questionTypes.length - 1)];
  
  if (questionType === 'toImproper') {
    // Convert mixed number to improper fraction
    const wholeNumber = getRandomInt(1, 3 + Math.floor(difficulty * 3));
    const denominator = getRandomInt(2, 6 + Math.floor(difficulty * 4));
    const numerator = getRandomInt(1, denominator - 1);
    
    const improperNumerator = wholeNumber * denominator + numerator;
    const correctAnswer = `${improperNumerator}/${denominator}`;
    
    const potentialDistractors = [
      `${improperNumerator + 1}/${denominator}`,
      `${wholeNumber + numerator}/${denominator}`,
      `${improperNumerator}/${denominator + 1}`,
    ];
    
    return {
      question: `Convert ${wholeNumber} ${numerator}/${denominator} to an improper fraction.`,
      correctAnswer: correctAnswer,
      options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
      questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
      hint: "Multiply the whole number by the denominator, then add the numerator. Put the result over the same denominator.",
      standard: "4.NF.B.3.b",
      concept: "Fractions 4th",
      grade: "G4",
      subtopic: "mixed numbers",
      difficultyRange: { min: 0.5, max: 1.0 },
      suggestedDifficulty: difficulty,
    };
  } else if (questionType === 'toMixed') {
    // Convert improper fraction to mixed number
    const denominator = getRandomInt(2, 6 + Math.floor(difficulty * 4));
    const wholeNumber = getRandomInt(1, 3 + Math.floor(difficulty * 3));
    const remainder = getRandomInt(1, denominator - 1);
    const improperNumerator = wholeNumber * denominator + remainder;

    const correctAnswer = `${wholeNumber} ${remainder}/${denominator}`;

    // Never emit "0 R/D" as a distractor — that's malformed mixed-number
    // notation. When the "one whole fewer" distractor would land on 0, drop
    // the whole part and just show the fraction instead.
    const oneFewerWhole = wholeNumber - 1 === 0
      ? `${remainder}/${denominator}`
      : `${wholeNumber - 1} ${remainder}/${denominator}`;
    // The "off-by-one on the remainder" distractor must stay a proper mixed
    // number: when remainder + 1 === denominator the naive form reads
    // "W D/D" (e.g. "2 5/5"), an improper-mixed artifact that equals W+1
    // and visually tells a student the answer isn't it. Clamp back down by
    // bumping the remainder low instead so the distractor is still a
    // plausible off-by-one, and swap to a "wrong denominator" shape when
    // the fraction would reduce to zero (remainder=1 → remainder-1=0).
    const bumpedRemainderDistractor = remainder + 1 < denominator
      ? `${wholeNumber} ${remainder + 1}/${denominator}`
      : remainder - 1 > 0
        ? `${wholeNumber} ${remainder - 1}/${denominator}`
        : `${wholeNumber} ${remainder}/${denominator + 1}`;
    const potentialDistractors = [
      `${wholeNumber + 1} ${remainder}/${denominator}`,
      bumpedRemainderDistractor,
      oneFewerWhole,
    ];
    
    return {
      question: `Convert ${improperNumerator}/${denominator} to a mixed number.`,
      correctAnswer: correctAnswer,
      options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
      questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
      hint: "Divide the numerator by the denominator. The quotient is the whole number, and the remainder becomes the new numerator.",
      standard: "4.NF.B.3.b",
      concept: "Fractions 4th",
      grade: "G4",
      subtopic: "mixed numbers",
      difficultyRange: { min: 0.5, max: 1.0 },
      suggestedDifficulty: difficulty,
    };
  } else {
    // Add two mixed numbers with same denominator
    const denominator = getRandomInt(3, 6 + Math.floor(difficulty * 3));
    const whole1 = getRandomInt(1, 3);
    const num1 = getRandomInt(1, denominator - 1);
    const whole2 = getRandomInt(1, 3);
    const num2 = getRandomInt(1, denominator - 1);
    
    let resultWhole = whole1 + whole2;
    let resultNum = num1 + num2;
    const carried = resultNum >= denominator;

    // Handle carrying
    if (carried) {
      resultWhole += 1;
      resultNum -= denominator;
    }

    const correctAnswer = resultNum === 0
      ? `${resultWhole}`
      : `${resultWhole} ${resultNum}/${denominator}`;

    // The old "forgot to carry" distractor was `(whole1+whole2) (num1+num2)/d`.
    // That expression is mathematically EQUAL to the correct answer for every
    // input — it's just the unsimplified form of the same value. A student
    // who correctly recognizes the equivalence (e.g. 2 5/5 = 3, or 2 6/5 =
    // 3 1/5) could legitimately pick that option and be marked wrong on a
    // mathematically equal choice. Replaced with a "forgot to add the second
    // fraction" misconception: the student added whole1+whole2, used num1 as
    // the final numerator, and never touched num2. That value is
    // (whole1+whole2) + num1/d, which is never equal to the correct answer
    // (would require num2 === 0, but num2 ≥ 1 by construction).
    const forgotSecondFractionDistractor = `${whole1 + whole2} ${num1}/${denominator}`;
    // The "off-by-one on the fractional part" distractor must stay a proper
    // mixed number: when resultNum + 1 === denominator the naive form reads
    // "W D/D" (an improper-mixed artifact that equals W+1). Pivot to the
    // "wrong denominator" shape in that case so the distractor is still a
    // plausible mistake AND still distinct from the no-carry forgot-to-carry
    // distractor (which already uses resultNum - 1). When the result had no
    // fractional part at all (resultNum === 0, i.e. a whole-number answer),
    // start from 1/d so the "add one more" shape still reads as a mixed
    // number.
    const bumpedFractionDistractor = resultNum === 0
      ? `${resultWhole} 1/${denominator}`
      : resultNum + 1 < denominator
        ? `${resultWhole} ${resultNum + 1}/${denominator}`
        : `${resultWhole} ${resultNum}/${denominator + 1}`;
    const potentialDistractors = [
      `${resultWhole + 1} ${resultNum === 0 ? 1 : resultNum}/${denominator}`,
      bumpedFractionDistractor,
      forgotSecondFractionDistractor,
    ];
    
    return {
      question: `What is ${whole1} ${num1}/${denominator} + ${whole2} ${num2}/${denominator}?`,
      correctAnswer: correctAnswer,
      options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
      questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
      hint: "Add the whole numbers together. Then add the fractions. If the fraction sum is greater than 1, carry over to the whole number.",
      standard: "4.NF.B.3.c",
      concept: "Fractions 4th",
      grade: "G4",
      subtopic: "mixed numbers",
      difficultyRange: { min: 0.5, max: 1.0 },
      suggestedDifficulty: difficulty,
    };
  }
}

/**
 * Generates a decimal addition question
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateDecimalAdditionQuestion(difficulty = 0.5) {
  const useHundredths = difficulty > 0.5 ? Math.random() < 0.7 : Math.random() < 0.3;

  let a, b, sum;
  if (useHundredths) {
    const maxWhole = Math.floor(5 + difficulty * 15);
    a = (getRandomInt(10, maxWhole * 100) / 100);
    b = (getRandomInt(10, maxWhole * 100) / 100);
    sum = parseFloat((a + b).toFixed(2));
    a = parseFloat(a.toFixed(2));
    b = parseFloat(b.toFixed(2));
  } else {
    const maxWhole = Math.floor(5 + difficulty * 15);
    a = (getRandomInt(1, maxWhole * 10) / 10);
    b = (getRandomInt(1, maxWhole * 10) / 10);
    sum = parseFloat((a + b).toFixed(1));
    a = parseFloat(a.toFixed(1));
    b = parseFloat(b.toFixed(1));
  }

  return {
    question: `What is ${a} + ${b}?`,
    correctAnswer: String(sum),
    options: [],
    questionType: QUESTION_TYPES.NUMERIC,
    hint: "Line up the decimal points, then add just like whole numbers. Don't forget to place the decimal point in your answer!",
    standard: "4.NF.C.7",
    concept: "Fractions 4th",
    grade: "G4",
    subtopic: "decimal operations",
    difficultyRange: { min: 0.4, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a decimal subtraction question
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateDecimalSubtractionQuestion(difficulty = 0.5) {
  const useHundredths = difficulty > 0.5 ? Math.random() < 0.7 : Math.random() < 0.3;

  let a, b;
  if (useHundredths) {
    const maxWhole = Math.floor(5 + difficulty * 15);
    a = (getRandomInt(10, maxWhole * 100) / 100);
    b = (getRandomInt(10, maxWhole * 100) / 100);
    a = parseFloat(a.toFixed(2));
    b = parseFloat(b.toFixed(2));
  } else {
    const maxWhole = Math.floor(5 + difficulty * 15);
    a = (getRandomInt(1, maxWhole * 10) / 10);
    b = (getRandomInt(1, maxWhole * 10) / 10);
    a = parseFloat(a.toFixed(1));
    b = parseFloat(b.toFixed(1));
  }

  // Ensure a >= b so result is non-negative
  if (a < b) {
    [a, b] = [b, a];
  }

  const diff = parseFloat((a - b).toFixed(useHundredths ? 2 : 1));

  return {
    question: `What is ${a} - ${b}?`,
    correctAnswer: String(diff),
    options: [],
    questionType: QUESTION_TYPES.NUMERIC,
    hint: "Line up the decimal points, then subtract just like whole numbers. You can add zeros to fill empty places.",
    standard: "4.NF.C.7",
    concept: "Fractions 4th",
    grade: "G4",
    subtopic: "decimal operations",
    difficultyRange: { min: 0.4, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a decimal multiplication question
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateDecimalMultiplicationQuestion(difficulty = 0.5) {
  let a, b, product;

  if (difficulty <= 0.5) {
    // Decimal × whole number
    a = (getRandomInt(1, 50) / 10);
    a = parseFloat(a.toFixed(1));
    b = getRandomInt(2, 6);
    product = parseFloat((a * b).toFixed(1));
  } else {
    // Decimal × decimal
    a = (getRandomInt(1, 30) / 10);
    b = (getRandomInt(1, 30) / 10);
    a = parseFloat(a.toFixed(1));
    b = parseFloat(b.toFixed(1));
    product = parseFloat((a * b).toFixed(2));
  }

  return {
    question: `What is ${a} × ${b}?`,
    correctAnswer: String(product),
    options: [],
    questionType: QUESTION_TYPES.NUMERIC,
    hint: "Multiply as if there are no decimals, then count the total decimal places in both numbers and place the decimal point that many places from the right.",
    standard: "4.NF.C.7",
    concept: "Fractions 4th",
    grade: "G4",
    subtopic: "decimal operations",
    difficultyRange: { min: 0.4, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a decimal division question (always divides evenly)
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateDecimalDivisionQuestion(difficulty = 0.5) {
  let dividend, divisor, quotient;

  if (difficulty <= 0.5) {
    // Decimal ÷ whole number — construct so it divides evenly
    divisor = getRandomInt(2, 5);
    quotient = (getRandomInt(1, 30) / 10);
    quotient = parseFloat(quotient.toFixed(1));
    dividend = parseFloat((quotient * divisor).toFixed(1));
  } else {
    // Decimal ÷ decimal — construct so it divides evenly
    divisor = (getRandomInt(2, 20) / 10);
    divisor = parseFloat(divisor.toFixed(1));
    quotient = getRandomInt(2, 8 + Math.floor(difficulty * 4));
    dividend = parseFloat((quotient * divisor).toFixed(2));
  }

  return {
    question: `What is ${dividend} ÷ ${divisor}?`,
    correctAnswer: String(quotient),
    options: [],
    questionType: QUESTION_TYPES.NUMERIC,
    hint: "If dividing by a decimal, move the decimal point in both numbers to make the divisor a whole number, then divide normally.",
    standard: "4.NF.C.7",
    concept: "Fractions 4th",
    grade: "G4",
    subtopic: "decimal operations",
    difficultyRange: { min: 0.4, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Dispatches to one of the 4 decimal operation generators at random
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateDecimalOperationsQuestion(difficulty = 0.5) {
  const generators = [
    generateDecimalAdditionQuestion,
    generateDecimalSubtractionQuestion,
    generateDecimalMultiplicationQuestion,
    generateDecimalDivisionQuestion,
  ];
  const selected = generators[getRandomInt(0, generators.length - 1)];
  return selected(difficulty);
}

/**
 * Generates random decimal values with minimum spacing between them
 * @param {number} count - Number of decimals to generate
 * @param {boolean} useHundredths - Whether to use hundredths precision
 * @param {number} minSpacing - Minimum spacing between any two values
 * @returns {number[]} Array of decimal values
 */
function generateSpacedDecimals(count, useHundredths, minSpacing) {
  const maxAttempts = 100;
  let attempts = 0;

  while (attempts < maxAttempts) {
    attempts++;
    const values = [];

    for (let i = 0; i < count; i++) {
      let val;
      if (useHundredths) {
        val = getRandomInt(1, 99) / 100;
      } else {
        val = getRandomInt(1, 9) / 10;
      }
      values.push(val);
    }

    values.sort((a, b) => a - b);
    let valid = true;
    for (let i = 1; i < values.length; i++) {
      if (values[i] - values[i - 1] < minSpacing) {
        valid = false;
        break;
      }
    }

    const unique = new Set(values.map(v => v.toFixed(2)));
    if (unique.size !== values.length) valid = false;

    if (valid) return values;
  }

  // Fallback: evenly-spaced values
  const step = 0.8 / (count + 1);
  return Array.from({ length: count }, (_, i) => {
    const val = 0.1 + step * (i + 1);
    return useHundredths
      ? Math.round(val * 100) / 100
      : Math.round(val * 10) / 10;
  });
}

/**
 * Generates a decimal number line drawing question
 * Students mark decimal points on a 0-1 ruler
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateDecimalNumberLineQuestion(difficulty = 0.5) {
  let numPoints, useHundredths, minSpacing;

  if (difficulty < 0.75) {
    numPoints = 2;
    useHundredths = false;
    minSpacing = 0.3;
  } else if (difficulty < 0.9) {
    numPoints = 3;
    useHundredths = true;
    minSpacing = 0.15;
  } else {
    numPoints = 4;
    useHundredths = true;
    minSpacing = 0.05;
  }

  const decimals = generateSpacedDecimals(numPoints, useHundredths, minSpacing);

  const formattedDecimals = decimals.map(d =>
    useHundredths ? d.toFixed(2) : d.toFixed(1)
  );

  // Shuffle so they aren't displayed in sorted order
  const displayOrder = shuffle([...formattedDecimals]);
  const decimalListStr = displayOrder.join('  ');

  const positionDescriptions = formattedDecimals.map(d => {
    const pct = (parseFloat(d) * 100).toFixed(0);
    return `${d} (at ${pct}% from the left end)`;
  }).join(', ');

  const expectedAnswer = `The student should place ${numPoints} marks on a 0-to-1 number line ruler (smallest unit 0.01) at: ${positionDescriptions}. Each mark should be within approximately 3 hundredths of the correct position. Accept marks that are dots, short vertical lines, X marks, or arrows.`;

  return {
    question: `Mark on the number line the following decimals: ${decimalListStr}`,
    correctAnswer: formattedDecimals.join(', '),
    expectedAnswer: expectedAnswer,
    options: [],
    questionType: QUESTION_TYPES.DRAWING,
    hint: `Each small tick mark on the ruler represents 0.01 (one hundredth). Find each decimal by counting tick marks from 0. For example, 0.50 is exactly halfway.`,
    standard: '4.NF.C.6',
    concept: 'Fractions 4th',
    grade: 'G4',
    subtopic: 'decimal number line',
    difficultyRange: { min: 0.6, max: 1.0 },
    suggestedDifficulty: difficulty,
    images: [
      {
        type: 'question',
        url: '/images/decimal_ruler.jpg',
        description: 'Number line ruler from 0 to 1 with tick marks at every hundredth'
      }
    ]
  };
}

const fractionsQuestions = {
  generateQuestion,
  generateEquivalentFractionsQuestion,
  generateFractionAdditionQuestion,
  generateFractionSubtractionQuestion,
  generateFractionComparisonQuestion,
  generateDecimalNotationQuestion,
  generateDecimalOperationsQuestion,
  generateDecimalAdditionQuestion,
  generateDecimalSubtractionQuestion,
  generateDecimalMultiplicationQuestion,
  generateDecimalDivisionQuestion,
  generateFractionMultiplicationQuestion,
  generateMixedNumbersQuestion,
  generateDecimalNumberLineQuestion,
  simplifyFraction,
  gcd,
};

export default fractionsQuestions;
