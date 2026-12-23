// Question generation for 4th Grade Operations & Algebraic Thinking topic
import { generateUniqueOptions, shuffle } from '../../../utils/question-helpers.js';
import { QUESTION_TYPES } from '../../../constants/topics.js';

// Helper functions
// Get random integer between min and max (inclusive)
function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Generates a random Operations & Algebraic Thinking question for 4th grade
 * @param {number} difficulty - Difficulty level from 0 to 1 (0=easiest, 1=hardest)
 * @param {string[]} allowedSubtopics - Optional array of allowed subtopic names. If provided, only questions from these subtopics will be generated.
 * @returns {Object} Question object with question, options, correctAnswer, hint, standard, etc.
 */
export function generateQuestion(difficulty = 0.5, allowedSubtopics = null) {
  // Map subtopic names to generators
  const subtopicToGenerator = {
    'multiplicative comparison': { generator: generateMultiplicativeComparisonQuestion, minDifficulty: 0.2, maxDifficulty: 1.0 },
    'prime vs composite': { generator: generatePrimeCompositeQuestion, minDifficulty: 0.4, maxDifficulty: 1.0 },
    'factors': { generator: generateFactorsQuestion, minDifficulty: 0.3, maxDifficulty: 1.0 },
    'multiples': { generator: generateMultiplesQuestion, minDifficulty: 0.3, maxDifficulty: 1.0 },
    'number patterns': [
      { generator: generateNumberPatternQuestion, minDifficulty: 0.0, maxDifficulty: 1.0 },
      { generator: generateSequenceCompletionQuestion, minDifficulty: 0.0, maxDifficulty: 1.0 },
      { generator: generatePatternRuleQuestion, minDifficulty: 0.5, maxDifficulty: 1.0 },
      { generator: generateTwoStepPatternQuestion, minDifficulty: 0.6, maxDifficulty: 1.0 },
    ],
    // Additional generators that don't map directly to index subtopics but are available
    'multi-digit multiplication': { generator: generateTwoDigitMultiplicationQuestion, minDifficulty: 0.3, maxDifficulty: 1.0 },
    'long division': { generator: generateLongDivisionNoRemainderQuestion, minDifficulty: 0.3, maxDifficulty: 1.0 },
    'long division with remainder': { generator: generateLongDivisionWithRemainderQuestion, minDifficulty: 0.7, maxDifficulty: 1.0 },
    'multiplication word problems': { generator: generateMultiplicationWordProblemQuestion, minDifficulty: 0.4, maxDifficulty: 1.0 },
    'division word problems': { generator: generateDivisionWordProblemQuestion, minDifficulty: 0.5, maxDifficulty: 1.0 },
  };
  
  // Normalize subtopic names for comparison
  const normalize = (str) => str.toLowerCase().trim();
  
  // If allowed subtopics are specified, filter to only those generators
  let questionTypes = [];
  if (allowedSubtopics && allowedSubtopics.length > 0) {
    const normalizedAllowed = allowedSubtopics.map(normalize);
    Object.entries(subtopicToGenerator).forEach(([subtopic, config]) => {
      if (normalizedAllowed.includes(normalize(subtopic))) {
        // Handle arrays (like number patterns which has multiple generators)
        if (Array.isArray(config)) {
          questionTypes.push(...config);
        } else {
          questionTypes.push(config);
        }
      }
    });
  } else {
    // Default: all question types
    Object.values(subtopicToGenerator).forEach(config => {
      if (Array.isArray(config)) {
        questionTypes.push(...config);
      } else {
        questionTypes.push(config);
      }
    });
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
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateMultiplicativeComparisonQuestion(difficulty = 0.5) {
  const base = getRandomInt(2, 8);
  const multiplier = getRandomInt(2, 6);
  const result = base * multiplier;
  const correctAnswer = result.toString();

  const scenarios = [
    {
      question: `Sarah has ${base} stickers. Tom has ${multiplier} times as many stickers as Sarah. How many stickers does Tom have?`,
      hint: `"${multiplier} times as many" means multiply ${base} by ${multiplier}.`,
    },
    {
      question: `A small box holds ${base} marbles. A large box holds ${multiplier} times as many marbles. How many marbles are in the large box?`,
      hint: `"${multiplier} times as many" means multiply ${base} by ${multiplier}.`,
    },
    {
      question: `Lisa collected ${base} shells. Maya collected ${multiplier} times as many shells as Lisa. How many shells did Maya collect?`,
      hint: `"${multiplier} times as many" means multiply ${base} by ${multiplier}.`,
    },
  ];

  const scenario = scenarios[getRandomInt(0, scenarios.length - 1)];

  return {
    question: scenario.question,
    correctAnswer: correctAnswer,
    questionType: 'numeric',
    hint: scenario.hint,
    standard: "4.OA.A.1",
    concept: "Operations & Algebraic Thinking",
    grade: "G4",
    subtopic: "multiplicative comparison",
    difficultyRange: { min: 0.2, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];

// Generate array of composite numbers
const COMPOSITES = (() => {
  const composites = [];
  for (let i = 4; i <= 100; i++) {
    if (!PRIMES.includes(i)) {
      composites.push(i);
    }
  }
  return composites;
})();

// Generate factors and non-factors for each composite number
const COMPOSITES_FNF = COMPOSITES.map(x => {
  const factors = [];
  const nonFactors = [];
  for (let i = 1; i <= x; i++) {
    if (x % i === 0) factors.push(i);
    else nonFactors.push(i);
  }
  return { number: x, factors: factors, nonFactors: nonFactors };
});

/**
 * Pick `count` distinct items from `pool` at random.
 */
function samplePool(pool, count) {
  const copy = [...pool];
  const picks = [];
  const take = Math.min(count, copy.length);
  for (let i = 0; i < take; i++) {
    const j = getRandomInt(0, copy.length - 1);
    picks.push(copy[j]);
    copy.splice(j, 1);
  }
  return picks;
}

/**
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generatePrimeCompositeQuestion(difficulty = 0.1) {
  // Two forms, chosen at random on every draw:
  //  1) "Which of these numbers is PRIME/COMPOSITE?" — always ships as a
  //     4-option MC (one correct + three distractors from the opposite bank).
  //     This is the primary form: the previous 2-option "Prime/Composite"
  //     form rendered as a 50 % coin flip inside a UI designed around a
  //     four-way pick, so a student could guess correctly without knowing
  //     what the words mean.
  //  2) "Is <n> a prime number or a composite number?" — the classic binary
  //     framing, preserved for content coverage but explicitly shipped as a
  //     2-option MC so the UI can render it as such where supported.
  //     Kept minority-share via the coin flip below.
  const useMcForm = Math.random() < 0.75;
  if (useMcForm) {
    const askPrime = Math.random() < 0.5;
    const correctPool = askPrime ? PRIMES : COMPOSITES;
    const distractorPool = askPrime ? COMPOSITES : PRIMES;
    const correctAnswer = correctPool[getRandomInt(0, correctPool.length - 1)];
    const distractors = samplePool(
      distractorPool.filter((n) => n !== correctAnswer),
      3
    );
    const options = [correctAnswer, ...distractors].map(String);
    // Shuffle in place: PRIMES and COMPOSITES are already disjoint, so
    // dedupe by string is a no-op, but keep the guard so the assertion
    // stays honest if the banks ever share a value.
    for (let i = options.length - 1; i > 0; i--) {
      const j = getRandomInt(0, i);
      [options[i], options[j]] = [options[j], options[i]];
    }
    return {
      question: askPrime
        ? 'Which of these numbers is PRIME?'
        : 'Which of these numbers is COMPOSITE?',
      correctAnswer: String(correctAnswer),
      options,
      questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
      hint: 'A prime number has exactly two factors: 1 and itself. A composite number has more than two factors.',
      standard: '4.OA.B.4',
      concept: 'Operations & Algebraic Thinking',
      grade: 'G4',
      subtopic: 'prime vs composite',
      difficultyRange: { min: 0.4, max: 1.0 },
      suggestedDifficulty: difficulty,
    };
  }

  const isPrime = Math.random() < 0.5;
  const testNumber = isPrime
    ? PRIMES[getRandomInt(0, PRIMES.length - 1)]
    : COMPOSITES[getRandomInt(0, COMPOSITES.length - 1)];
  const correctAnswer = isPrime ? 'Prime' : 'Composite';
  return {
    question: `Is ${testNumber} a prime number or a composite number?`,
    correctAnswer: correctAnswer,
    options: ['Prime', 'Composite'],
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: 'A prime number has exactly two factors: 1 and itself. A composite number has more than two factors.',
    standard: '4.OA.B.4',
    concept: 'Operations & Algebraic Thinking',
    grade: 'G4',
    subtopic: 'prime vs composite',
    difficultyRange: { min: 0.4, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateFactorsQuestion(difficulty = 0.5) {

  const base = COMPOSITES[getRandomInt(0, COMPOSITES.length - 1)];
  const factors = COMPOSITES_FNF.find(item => item.number === base).factors;

  const correctFactor = factors[getRandomInt(1, factors.length - 2)]; // Skip 1 and the number itself
  const correctAnswer = correctFactor.toString();
  const getNonFactors = COMPOSITES_FNF.find(item => item.number === base).nonFactors;
  // Small composites like 4 only have one non-factor in [1..n] (just 3), which
  // shipped a 2-option MC. Pad with numbers just beyond n so we always land
  // at four options.
  const factorSet = new Set(factors);
  const extraNonFactors = [];
  for (let candidate = base + 1; extraNonFactors.length < 4 && candidate <= base + 12; candidate += 1) {
    if (base % candidate !== 0 && !factorSet.has(candidate)) {
      extraNonFactors.push(candidate);
    }
  }
  const potentialDistractors = [...getNonFactors, ...extraNonFactors].map(n => n.toString());


  return {
    question: `Which of these is a factor of ${base}?`,
    correctAnswer: correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors, 4)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `A factor of ${base} divides evenly into ${base} with no remainder.`,
    standard: "4.OA.B.4",
    concept: "Operations & Algebraic Thinking",
    grade: "G4",
    subtopic: "factors",
    difficultyRange: { min: 0.3, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a multiples question
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateMultiplesQuestion(difficulty = 0.5) {
  const questionTypes = ['identify', 'find', 'common'];
  const questionType = questionTypes[getRandomInt(0, Math.min(2, Math.floor(difficulty * 3)))];
  
  if (questionType === 'identify') {
    // Identify which number is a multiple. base starts at 3 so we always have
    // at least 2 distinct non-multiple offsets within one "step" of the
    // target (base=2 only allowed offset of +1, yielding a single distractor).
    const base = getRandomInt(3, 9);
    const multiplier = getRandomInt(2, 12);
    const correctAnswer = (base * multiplier).toString();

    // Generate non-multiples as distractors using both positive and negative
    // offsets so we have enough candidates even when base is small.
    const potentialDistractors = [];
    for (let i = 0; potentialDistractors.length < 3 && i < 40; i++) {
      const offset = getRandomInt(1, base - 1) * (Math.random() < 0.5 ? 1 : -1);
      const nonMultiple = base * multiplier + offset;
      if (nonMultiple > 0 && nonMultiple % base !== 0 && !potentialDistractors.includes(nonMultiple.toString())) {
        potentialDistractors.push(nonMultiple.toString());
      }
    }
    
    return {
      question: `Which of these is a multiple of ${base}?`,
      correctAnswer: correctAnswer,
      options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
      questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
      hint: `A multiple of ${base} can be divided by ${base} with no remainder. Think: ${base}, ${base * 2}, ${base * 3}, ${base * 4}...`,
      standard: "4.OA.B.4",
      concept: "Operations & Algebraic Thinking",
      grade: "G4",
      subtopic: "multiples",
      difficultyRange: { min: 0.3, max: 1.0 },
      suggestedDifficulty: difficulty,
    };
  } else if (questionType === 'find') {
    // Find the nth multiple
    const base = getRandomInt(3, 9);
    const nth = getRandomInt(4, 10);
    const correctAnswer = (base * nth).toString();
    
    const potentialDistractors = [
      (base * (nth + 1)).toString(),
      (base * (nth - 1)).toString(),
      (base + nth).toString(),
    ];
    
    const ordinals = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
    const ordinal = nth <= 10 ? ordinals[nth] : `${nth}th`;
    
    return {
      question: `What is the ${ordinal} multiple of ${base}?`,
      correctAnswer: correctAnswer,
      options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
      questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
      hint: `List the multiples of ${base}: ${base}, ${base * 2}, ${base * 3}... and count to the ${ordinal} one.`,
      standard: "4.OA.B.4",
      concept: "Operations & Algebraic Thinking",
      grade: "G4",
      subtopic: "multiples",
      difficultyRange: { min: 0.3, max: 1.0 },
      suggestedDifficulty: difficulty,
    };
  } else {
    // Find common multiples
    const num1 = getRandomInt(2, 6);
    let num2 = getRandomInt(2, 6);
    // Bounded re-roll instead of a raw `while` so a pathological random
    // stream can't theoretically spin here. Fallback picks a guaranteed-
    // distinct neighbor if 20 draws happen to all collide.
    let lcmSafety = 0;
    while (num2 === num1 && lcmSafety < 20) {
      num2 = getRandomInt(2, 6);
      lcmSafety += 1;
    }
    if (num2 === num1) {
      num2 = num1 === 6 ? 2 : num1 + 1;
    }
    
    // Find the least common multiple
    const lcm = (num1 * num2) / gcd(num1, num2);
    const correctAnswer = lcm.toString();
    
    return {
      question: `What is the least common multiple (LCM) of ${num1} and ${num2}?`,
      correctAnswer: correctAnswer,
      questionType: 'numeric',
      hint: `List multiples of ${num1} (${num1}, ${num1 * 2}, ${num1 * 3}...) and multiples of ${num2} (${num2}, ${num2 * 2}, ${num2 * 3}...). Find the smallest number that appears in both lists!`,
      standard: "4.OA.B.4",
      concept: "Operations & Algebraic Thinking",
      grade: "G4",
      subtopic: "multiples",
      difficultyRange: { min: 0.3, max: 1.0 },
      suggestedDifficulty: difficulty,
    };
  }
}

// GCD helper for LCM calculation
function gcd(a, b) {
  while (b !== 0) {
    const temp = b;
    b = a % b;
    a = temp;
  }
  return a;
}

/**
 * Generates a number pattern recognition question
 */
/**
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateNumberPatternQuestion(difficulty = 0.5) {
  const step = getRandomInt(2, 12);
  const startNum = getRandomInt(1, 20);
  const length = getRandomInt(4, 6);
  
  const sequence = [];
  for (let i = 0; i < length; i++) {
    sequence.push(startNum + (step * i));
  }
  
  const nextValue = startNum + (step * length);
  const correctAnswer = nextValue.toString();
  // Pick an off-by-small offset that CAN'T collide with the step-sized
  // distractors above. The previous `getRandomInt(1, 5)` could land on the
  // step itself (steps 2-5 overlap the offset range), silently collapsing the
  // pool to 2 distractors and shipping a 3-option MC.
  const offsetCandidates = [1, 2, 3, 4, 5].filter((n) => n !== step && n !== -step);
  const smallOffset = offsetCandidates[getRandomInt(0, offsetCandidates.length - 1)];
  const potentialDistractors = [
    (nextValue + step).toString(),
    (nextValue - step).toString(),
    (nextValue + smallOffset).toString(),
    // A fourth "step away in the other direction" fallback keeps the MC at
    // 4 options if the off-by-small distractor happens to collide with
    // nextValue - step (possible when step is large and smallOffset maps the
    // opposite way).
    (nextValue - smallOffset).toString(),
  ];
  
  return {
    question: `Look at this number pattern and fill in the blank with the next number: ${sequence.join(', ')}, ___ `,
    correctAnswer: correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `Look at the difference between each number. The pattern adds a constant each time.`,
    standard: "4.OA.C.5",
    concept: "Operations & Algebraic Thinking",
    grade: "G4",
    subtopic: "number patterns",
    difficultyRange: { min: 0.0, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a number sequence completion question with missing number
 */
/**
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateSequenceCompletionQuestion(difficulty = 0.5) {
  const step = getRandomInt(3, 15);
  const startNum = getRandomInt(5, 25);
  const length = getRandomInt(5, 7);
  
  const sequence = [];
  for (let i = 0; i < length; i++) {
    sequence.push(startNum + (step * i));
  }
  
  // Remove one number from the middle for the question
  const missingIndex = getRandomInt(2, length - 2);
  const missingValue = sequence[missingIndex];
  const questionSequence = [...sequence];
  questionSequence[missingIndex] = "___";
  const correctAnswer = missingValue.toString();
  
  return {
    question: `Find the missing number in this pattern: ${questionSequence.join(', ')}`,
    correctAnswer: correctAnswer,
    questionType: QUESTION_TYPES.FILL_IN_THE_BLANKS,
    hint: `The pattern increases by a constant each time. What number is missing?`,
    standard: "4.OA.C.5",
    concept: "Operations & Algebraic Thinking",
    grade: "G4",
    subtopic: "number patterns",
    difficultyRange: { min: 0.0, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a pattern rule identification question
 */
/**
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generatePatternRuleQuestion(difficulty = 0.5) {
  const step = getRandomInt(3, 10);
  const startNum = getRandomInt(2, 15);
  const sequence = [];
  
  for (let i = 0; i < 5; i++) {
    sequence.push(startNum + (step * i));
  }
  
  const rules = [
    { text: `Start at ${startNum}, add ${step} each time`, correct: true },
    { text: `Start at ${startNum}, add ${step + 1} each time`, correct: false },
    { text: `Start at ${startNum}, multiply by ${step} each time`, correct: false },
    { text: `Start at ${startNum}, add ${step - 1} each time`, correct: false },
  ];
  
  const correctRule = rules.find(r => r.correct).text;
  const incorrectRules = rules.filter(r => !r.correct).map(r => r.text);
  
  return {
    question: `Look at this pattern: ${sequence.join(', ')}. What is the rule?`,
    correctAnswer: correctRule,
    options: shuffle(generateUniqueOptions(correctRule, incorrectRules)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `Look at how much each number increases from the previous one.`,
    standard: "4.OA.C.5",
    concept: "Operations & Algebraic Thinking",
    grade: "G4",
    subtopic: "number patterns",
    difficultyRange: { min: 0.5, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a two-step number pattern question
 */
/**
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateTwoStepPatternQuestion(difficulty = 0.5) {
  // More complex patterns for 4th grade
  let step1 = getRandomInt(2, 9);
  let step2 = getRandomInt(2, 9);
  let startNum = getRandomInt(2, 10);

  // Pick an operation, then constrain step1/step2/startNum so the whole
  // sequence (including the answer) stays non-negative — 4th-grade pattern
  // questions should never display negative numbers.
  const opName = ["add then multiply", "multiply then add", "subtract then add"][getRandomInt(0, 2)];
  if (opName === "subtract then add") {
    // Each "subtract step1, add step2" pair changes the running value by
    // (step2 - step1). Require step2 > step1 so the sequence trends upward,
    // and require startNum > step1 so the first subtraction stays positive.
    step1 = getRandomInt(2, 5);
    step2 = getRandomInt(step1 + 1, step1 + 4);
    startNum = getRandomInt(step1 + 1, step1 + 9);
  }

  const operations = {
    "add then multiply": { name: "add then multiply", func1: (n) => (n + step1), func2: (n) => n * step2 },
    "multiply then add": { name: "multiply then add", func1: (n) => (n * step1), func2: (n) => n + step2 },
    "subtract then add": { name: "subtract then add", func1: (n) => (n - step1), func2: (n) => n + step2 },
  };
  const operation = operations[opName];
  const sequence = [];
  sequence.push(startNum);
  for (let i = 1; i < 4; i+=2) {
      sequence.push(operation.func1(sequence[i - 1]));
      if (operation.func2) {
        sequence.push(operation.func2(sequence[i]));
      }
  }
  
  let nextValue;

  nextValue = operation.func1(sequence[sequence.length - 1]);

  const correctAnswer = nextValue.toString();

  // Generate hint based on the operation
  let hint;
  if (operation.name === "add then multiply") {
    hint = "First step is addition, second step is multiplication. Look carefully at how each number in the sequence changes from one to the next.";
  } else if (operation.name === "multiply then add") {
    hint = "First step is multiplication, second step is addition. Look carefully at how each number in the sequence changes from one to the next.";
  } else if (operation.name === "subtract then add") {
    hint = "First step is subtraction, second step is addition. Look carefully at how each number in the sequence changes from one to the next.";
  }

  return {
    question: `Look at this pattern and fill in the blank with the next number: ${sequence.join(', ')}, ___.`,
    correctAnswer: correctAnswer,
    questionType: QUESTION_TYPES.FILL_IN_THE_BLANKS,
    hint: hint,
    standard: "4.OA.C.5",
    concept: "Operations & Algebraic Thinking",
    grade: "G4",
    subtopic: "number patterns",
    difficultyRange: { min: 0.6, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a long division question with remainder
 */
/**
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateLongDivisionWithRemainderQuestion(difficulty = 0.5) {
  const divisor = getRandomInt(2, 9);
  const quotient = getRandomInt(3, 12);
  const remainder = getRandomInt(1, divisor - 1);
  const dividend = (quotient * divisor) + remainder;
  const correctAnswer = `${quotient} remainder ${remainder}`;
  // A valid remainder is strictly less than the divisor, so we never emit a
  // distractor whose remainder equals (or exceeds) the divisor — the old
  // `remainder + 1` distractor shipped "4 remainder 6" for 25 ÷ 6, which a
  // student could rule out just from the invariant. When remainder+1 would
  // reach the divisor, fall back to a different remainder-tweak distractor.
  const altRemainder = remainder + 1 < divisor
    ? remainder + 1
    : Math.max(0, remainder - 1);
  const potentialDistractors = [
      `${quotient + 1} remainder ${remainder}`,
      `${quotient} remainder ${altRemainder}`,
      `${quotient - 1} remainder ${remainder}`,
      // A fourth misconception-ordered candidate keeps the MC at 4 options
      // when altRemainder collides with the correct remainder (that happens
      // only when remainder===1 and divisor===2).
      `${quotient + 1} remainder ${altRemainder}`,
  ];

  return {
    question: `What is ${dividend} ÷ ${divisor}?`,
    correctAnswer: correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `How many times does ${divisor} go into ${dividend}? Don't forget the remainder!`,
    standard: "4.NBT.B.6",
    concept: "Operations & Algebraic Thinking",
    grade: "G4",
    subtopic: "long division with remainder",
    difficultyRange: { min: 0.7, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a long division question without remainder
 */
/**
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateLongDivisionNoRemainderQuestion(difficulty = 0.5) {
  const divisor = getRandomInt(2, 9);
  const quotient = getRandomInt(4, 15);
  const dividend = quotient * divisor;
  const correctAnswer = quotient.toString();
  const potentialDistractors = [
      (quotient + 1).toString(),
      (quotient - 1).toString(),
      (quotient + getRandomInt(2, 4)).toString(),
  ];

  return {
    question: `What is ${dividend} ÷ ${divisor}?`,
    correctAnswer: correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `Think: ${divisor} times what number equals ${dividend}?`,
    standard: "4.NBT.B.6",
    concept: "Operations & Algebraic Thinking",
    grade: "G4",
    subtopic: "long division",
    difficultyRange: { min: 0.3, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a two-digit by one-digit multiplication question
 */
/**
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateTwoDigitMultiplicationQuestion(difficulty = 0.5) {
  const twoDigit = getRandomInt(11, 99);
  const oneDigit = getRandomInt(2, 9);
  const result = twoDigit * oneDigit;
  const correctAnswer = result.toString();

  return {
    question: `What is ${twoDigit} × ${oneDigit}?`,
    correctAnswer: correctAnswer,
    questionType: 'numeric',
    hint: `Break it down: multiply the ones place first, then the tens place. Don't forget to carry over!`,
    standard: "4.NBT.B.5",
    concept: "Operations & Algebraic Thinking",
    grade: "G4",
    subtopic: "multi-digit multiplication",
    difficultyRange: { min: 0.3, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a word problem involving two-digit multiplication
 */
/**
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateMultiplicationWordProblemQuestion(difficulty = 0.5) {
  const groups = getRandomInt(12, 48);
  const itemsPerGroup = getRandomInt(3, 8);
  const total = groups * itemsPerGroup;
  const correctAnswer = total.toString();
  
  const scenarios = [
    {
      question: `There are ${groups} boxes with ${itemsPerGroup} pencils in each box. How many pencils are there in total?`,
      context: "pencils and boxes",
    },
    {
      question: `A theater has ${groups} rows with ${itemsPerGroup} seats in each row. How many seats are there altogether?`,
      context: "theater seats",
    },
    {
      question: `Sarah collects ${groups} sticker sheets with ${itemsPerGroup} stickers on each sheet. How many stickers does she have?`,
      context: "stickers",
    },
    {
      question: `A library has ${groups} shelves with ${itemsPerGroup} books on each shelf. How many books are there in total?`,
      context: "library books",
    },
  ];
  
  const scenario = scenarios[getRandomInt(0, scenarios.length - 1)];

  return {
    question: scenario.question,
    correctAnswer: correctAnswer,
    questionType: QUESTION_TYPES.NUMERIC,
    hint: `This is ${groups} groups of ${itemsPerGroup}. Multiply ${groups} × ${itemsPerGroup}.`,
    standard: "4.OA.A.2",
    concept: "Operations & Algebraic Thinking",
    grade: "G4",
    subtopic: "multiplication word problems",
    difficultyRange: { min: 0.4, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a division word problem with remainder
 */
/**
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateDivisionWordProblemQuestion(difficulty = 0.5) {
  const divisor = getRandomInt(3, 8);
  const quotient = getRandomInt(4, 12);
  const remainder = getRandomInt(1, divisor - 1);
  const dividend = (quotient * divisor) + remainder;
  const correctAnswer = `${quotient} with ${remainder} left over`;
  
  const scenarios = [
    {
      question: `${dividend} students are divided equally into ${divisor} groups. How many students are in each group, and how many students are left over?`,
      unit: "students",
    },
    {
      question: `There are ${dividend} cookies to be shared equally among ${divisor} children. How many cookies does each child get, and how many cookies are left over?`,
      unit: "cookies",
    },
    {
      question: `A teacher has ${dividend} stickers to give equally to ${divisor} students. How many stickers does each student get, and how many stickers are left over?`,
      unit: "stickers",
    },
  ];
  
  const scenario = scenarios[getRandomInt(0, scenarios.length - 1)];
  // A valid remainder is strictly less than the divisor, so skip the
  // "remainder + 1" distractor when it would reach (or exceed) the divisor.
  const altRemainder = remainder + 1 < divisor
    ? remainder + 1
    : Math.max(0, remainder - 1);
  const potentialDistractors = [
      `${quotient + 1} with ${remainder} left over`,
      `${quotient} with ${altRemainder} left over`,
      `${quotient - 1} with ${remainder} left over`,
      `${quotient + 1} with ${altRemainder} left over`,
  ];

  return {
    question: scenario.question,
    correctAnswer: correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `Divide ${dividend} by ${divisor}. How many complete groups can you make?`,
    standard: "4.OA.A.3",
    concept: "Operations & Algebraic Thinking",
    grade: "G4",
    subtopic: "division word problems",
    difficultyRange: { min: 0.5, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

const operationsAlgebraicThinkingQuestions = {
  generateQuestion,
  generateMultiplicativeComparisonQuestion,
  generatePrimeCompositeQuestion,
  generateFactorsQuestion,
  generateMultiplesQuestion,
  generateNumberPatternQuestion,
  generateSequenceCompletionQuestion,
  generatePatternRuleQuestion,
  generateTwoStepPatternQuestion,
  generateLongDivisionWithRemainderQuestion,
  generateLongDivisionNoRemainderQuestion,
  generateTwoDigitMultiplicationQuestion,
  generateMultiplicationWordProblemQuestion,
  generateDivisionWordProblemQuestion,
};

export default operationsAlgebraicThinkingQuestions;
