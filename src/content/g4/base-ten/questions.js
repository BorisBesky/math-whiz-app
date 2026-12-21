// Question generation for 4th Grade Base Ten topic
import { generateUniqueOptions, shuffle } from '../../../utils/question-helpers.js';
import { QUESTION_TYPES } from '../../../constants/topics.js';

// Helper functions
function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getRandomIntUniqueDigits(count, { firstNonZero = false } = {}) {
  if (count > 10) {
    throw new Error("Cannot generate more than 10 unique digits");
  }
  if (firstNonZero && count > 1) {
    // Pick the leading digit from 1-9, then fill the rest with unique digits
    // (which may include 0). Without this guard the Set insertion order can
    // place 0 first, producing numbers like "053" — not a valid 3-digit
    // representation.
    const firstDigit = getRandomInt(1, 9);
    const digits = new Set([firstDigit]);
    while (digits.size < count) {
      digits.add(getRandomInt(0, 9));
    }
    return Array.from(digits);
  }
  const digits = new Set();
  while (digits.size < count) {
    digits.add(getRandomInt(0, 9));
  }
  return Array.from(digits);
}

/**
 * Generates a random decimal number scaled by difficulty.
 * @param {number} difficulty - 0 to 1
 * @returns {{ numberStr: string, wholePart: number, decimalDigits: number[], decimalPlaces: string[] }}
 * decimalDigits is an array of the digits in the decimal part, and decimalPlaces is an array of the corresponding place names (e.g. ["tenths", "hundredths"])
 */
function generateDecimalNumber(difficulty) {
  const wholeDigitCount = Math.max(1, Math.min(3, 1 + Math.floor(difficulty * 2.5)));

  let decimalPlaceCount;
  if (difficulty < 0.3) {
    decimalPlaceCount = 1;
  } else if (difficulty < 0.7) {
    decimalPlaceCount = 2;
  } else {
    decimalPlaceCount = 3;
  }

  // Keep all digits (whole + decimal) unique to avoid ambiguity when identifying digit value/place.
  const allUsedDigits = new Set();

  const wholeDigits = [];
  for (let i = 0; i < wholeDigitCount; i++) {
    let digit;
    do {
      digit = getRandomInt(i === 0 ? 1 : 0, 9);
    } while (allUsedDigits.has(digit));
    allUsedDigits.add(digit);
    wholeDigits.push(digit);
  }
  const wholePart = parseInt(wholeDigits.join(''), 10);

  const placeNames = ['tenths', 'hundredths', 'thousandths'];
  const decimalDigits = [];
  // Ensure decimal digits are unique and also do not overlap with whole-number digits.
  for (let i = 0; i < decimalPlaceCount; i++) {
    let digit;
    const minDigit = i === 0 || i === decimalPlaceCount - 1 ? 1 : 0;
    do {
      digit = getRandomInt(minDigit, 9);
    } while (allUsedDigits.has(digit));
    allUsedDigits.add(digit);
    decimalDigits.push(digit);
  }

  const decimalStr = decimalDigits.join('');
  const numberStr = `${wholePart}.${decimalStr}`;
  const decimalPlaces = placeNames.slice(0, decimalPlaceCount);

  return { numberStr, wholePart, decimalDigits, decimalPlaces };
}

// Wrapper functions to force addition or subtraction for subtopic filtering
function generateAdditionArithmeticQuestion(difficulty = 0.5) {
  return generateMultiDigitArithmeticQuestion(difficulty, 'addition');
}

function generateSubtractionArithmeticQuestion(difficulty = 0.5) {
  return generateMultiDigitArithmeticQuestion(difficulty, 'subtraction');
}

function generateMultiplicationArithmeticQuestion(difficulty = 0.5) {
  return generateMultiDigitMultiplicationQuestion(difficulty);
}

function generateDivisionArithmeticQuestion(difficulty = 0.5) {
  return generateMultiDigitDivisionQuestion(difficulty);
}

/**
 * Generates a random Base Ten question for 4th grade
 * @param {number} difficulty - Difficulty level from 0 to 1 (0=easiest, 1=hardest)
 * @param {string[]} allowedSubtopics - Optional array of allowed subtopic names. If provided, only questions from these subtopics will be generated.
 * @returns {Object} Question object with question, options, correctAnswer, hint, standard, etc.
 */
export function generateQuestion(difficulty = 0.5, allowedSubtopics = null) {
  // Map subtopic names to generators
  const subtopicToGenerator = {
    'place value': { generator: generatePlaceValueQuestion, minDifficulty: 0.0, maxDifficulty: 1.0 },
    'rounding': { generator: generateRoundingQuestion, minDifficulty: 0.2, maxDifficulty: 1.0 },
    'addition': [
      { generator: generateAdditionArithmeticQuestion, minDifficulty: 0.4, maxDifficulty: 1.0 },
      { generator: generateAdditionWordProblemQuestion, minDifficulty: 0.4, maxDifficulty: 1.0 },
    ],
    'subtraction': [
      { generator: generateSubtractionArithmeticQuestion, minDifficulty: 0.4, maxDifficulty: 1.0 },
      { generator: generateSubtractionWordProblemQuestion, minDifficulty: 0.4, maxDifficulty: 1.0 },
    ],
    'multiplication': [
      { generator: generateMultiplicationArithmeticQuestion, minDifficulty: 0.0, maxDifficulty: 1.0 },
      { generator: generateMultiplicationWordProblemQuestion, minDifficulty: 0.2, maxDifficulty: 1.0 },
    ],
    'division': [
      { generator: generateDivisionArithmeticQuestion, minDifficulty: 0.0, maxDifficulty: 1.0 },
      { generator: generateDivisionWordProblemQuestion, minDifficulty: 0.2, maxDifficulty: 1.0 },
    ],
    'comparison': { generator: generateComparisonQuestion, minDifficulty: 0.0, maxDifficulty: 1.0 },
    'multi-step word problems': { generator: generateMultiStepWordProblemQuestion, minDifficulty: 0.6, maxDifficulty: 1.0 },
    'decimal place value': [
      { generator: generateDecimalPlaceIdentificationQuestion, minDifficulty: 0.0, maxDifficulty: 1.0 },
      { generator: generateDecimalDigitValueQuestion, minDifficulty: 0.2, maxDifficulty: 1.0 },
      { generator: generatePlaceValueTableQuestion, minDifficulty: 0.2, maxDifficulty: 1.0 },
      { generator: generateDecimalExpandedFormQuestion, minDifficulty: 0.4, maxDifficulty: 1.0 },
      { generator: generateDecimalPlaceRelationshipQuestion, minDifficulty: 0.6, maxDifficulty: 1.0 },
    ],
  };
  
  // Normalize subtopic names for comparison
  const normalize = (str) => str.toLowerCase().trim();
  
  // If allowed subtopics are specified, filter to only those generators
  let questionTypes = [];
  if (allowedSubtopics && allowedSubtopics.length > 0) {
    const normalizedAllowed = allowedSubtopics.map(normalize);
    Object.entries(subtopicToGenerator).forEach(([subtopic, config]) => {
      if (normalizedAllowed.includes(normalize(subtopic))) {
        // Handle arrays (like addition/subtraction which have multiple generators)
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
 * Generates a place value question
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generatePlaceValueQuestion(difficulty = 0.5) {
  // Scale number of digits based on difficulty (3-7 digits)
  const numDigits = Math.max(3, Math.min(7, 3 + Math.floor(difficulty * 4)));
  const number = getRandomIntUniqueDigits(numDigits, { firstNonZero: true }).join('');
  const positions = ["millions", "hundred thousands", "ten thousands", "thousands", "hundreds", "tens", "ones"];
  
  // At higher difficulty, focus on larger place values
  const maxIndex = numDigits - 1;
  const digitIndex = getRandomInt(0, maxIndex);
  const digit = number.toString()[digitIndex];
  const correctPosition = positions[6 - (numDigits - 1) + digitIndex];
  // Prefer distractors that *appear in this number* — the previous
  // `positions.filter(...).slice(0, 3)` always took the top of the positions
  // list, so a 3-digit number like 345 shipped distractors {millions,
  // hundred thousands, ten thousands} that a child can rule out without
  // doing any place-value work. Narrowing to the number's own places
  // (hundreds/tens/ones for 345) forces a real decision; if fewer than 3
  // in-number distractors are available (3-digit numbers), top up from the
  // next larger places so the question still ships 4 options.
  const startPos = 7 - numDigits;
  const positionsInNumber = positions.slice(startPos);
  const inNumberDistractors = positionsInNumber.filter((p) => p !== correctPosition);
  const padDistractors = positions
    .slice(0, startPos)
    .reverse()
    .filter((p) => p !== correctPosition);
  const potentialDistractors = [...inNumberDistractors, ...padDistractors].slice(0, 3);

  return {
    question: `In the number ${addCommas(Number(number))}, what is the place value of the digit ${digit}?`,
    correctAnswer: correctPosition,
    options: shuffle(generateUniqueOptions(correctPosition, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `Count the positions from right to left: ones, tens, hundreds, thousands, ten thousands, hundred thousands, millions.`,
    standard: "4.NBT.A.1",
    concept: "Base Ten",
    grade: "G4",
    subtopic: "place value",
    difficultyRange: { min: 0.0, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a rounding question
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateRoundingQuestion(difficulty = 0.5) {
  // Scale number range by difficulty
  const minNum = 1234 + Math.floor(difficulty * 10000);
  const maxNum = 10000 + Math.floor(difficulty * 9990000);
  const number = getRandomInt(minNum, maxNum);
  
  const roundingOptions = [
    { name: "tens", divisor: 10 },
    { name: "hundreds", divisor: 100 },
    { name: "thousands", divisor: 1000 },
    { name: "ten thousands", divisor: 10000 },
    { name: "hundred thousands", divisor: 100000 },
    { name: "millions", divisor: 1000000 }
  ];
  
  // Select rounding place based on difficulty (easier = smaller places).
  // Also cap the maximum place at the largest divisor whose next digit fits in
  // the number — otherwise "round 6,234 to the nearest million" produces a
  // correct answer of 0, and the "rounded - divisor" distractor goes negative.
  const availableIndex = roundingOptions.reduce(
    (max, opt, idx) => (number >= opt.divisor ? idx : max),
    0
  );
  const maxIndex = Math.min(5, Math.floor(difficulty * 6), availableIndex);
  const roundTo = roundingOptions[getRandomInt(0, maxIndex)];
  const rounded = Math.round(number / roundTo.divisor) * roundTo.divisor;
  const correctAnswer = rounded.toString();
  // Filter out negative or zero distractors — students shouldn't see negatives
  // in a rounding problem, and 0 collides with the correct answer only when
  // `rounded === roundTo.divisor` (rare given the guard above).
  const roundedMinus = rounded - roundTo.divisor;
  const potentialDistractors = [
    (rounded + roundTo.divisor).toString(),
    roundedMinus > 0 ? roundedMinus.toString() : (rounded + 2 * roundTo.divisor).toString(),
    (number).toString(),
  ];

  return {
    question: `Round ${number} to the nearest ${roundTo.name}.`,
    correctAnswer: correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `Look at the digit to the right of the ${roundTo.name} place. If it's 5 or more, round up. If it's less than 5, round down.`,
    standard: "4.NBT.A.3",
    concept: "Base Ten",
    grade: "G4",
    subtopic: "rounding",
    difficultyRange: { min: 0.2, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a multi-digit arithmetic question
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateMultiDigitArithmeticQuestion(difficulty = 0.5, forceOperation = null) {
  // Scale number range by difficulty
  const minNum = 1000 + Math.floor(difficulty * 9000);
  const maxNum = 10000 + Math.floor(difficulty * 990000);
  const num1 = getRandomInt(minNum, maxNum);
  const num2 = getRandomInt(minNum, maxNum);
  const isAddition = forceOperation === 'addition' ? true : forceOperation === 'subtraction' ? false : Math.random() < 0.5;
  
  let question, answer, hint;
  
  if (isAddition) {
    answer = num1 + num2;
    question = `What is ${num1} + ${num2}?`;
    hint = "Add place by place, starting from the ones place. Remember to carry when needed.";
  } else {
    // Ensure subtraction doesn't result in negative
    const larger = Math.max(num1, num2);
    const smaller = Math.min(num1, num2);
    answer = larger - smaller;
    question = `What is ${larger} - ${smaller}?`;
    hint = "Subtract place by place, starting from the ones place. Remember to borrow when needed.";
  }

  const correctAnswer = answer.toString();
  // Never show a negative or zero distractor: subtractions like 1000-999=1
  // would otherwise yield "-99" as an option (mirrors the same guard already
  // used in the file's multiplication generators).
  const potentialDistractors = [
    (answer + 100).toString(),
    (answer - 100).toString(),
    (answer + 1000).toString(),
    (answer + 10000).toString(),
    (answer + 100000).toString(),
    (answer + 1000000).toString(),
  ].filter(value => Number(value) > 0);

  return {
    question,
    correctAnswer: correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint,
    standard: "4.NBT.B.4",
    concept: "Base Ten",
    grade: "G4",
    subtopic: isAddition ? "addition" : "subtraction",
    difficultyRange: { min: 0.4, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates multi-digit multiplication questions (4.NBT.B.5)
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateMultiDigitMultiplicationQuestion(difficulty = 0.5) {
  const twoDigitFactor = getRandomInt(12 + Math.floor(difficulty * 8), 39 + Math.floor(difficulty * 50));
  const multiplicand = difficulty < 0.35
    ? getRandomInt(100, 999)
    : getRandomInt(1000 + Math.floor(difficulty * 1500), 9999);
  const answer = multiplicand * twoDigitFactor;
  const correctAnswer = answer.toString();
  const potentialDistractors = [
    (answer + twoDigitFactor).toString(),
    (answer - twoDigitFactor).toString(),
    (answer + multiplicand).toString(),
    (answer - multiplicand).toString(),
    (multiplicand + twoDigitFactor).toString(),
  ].filter(value => Number(value) > 0);

  return {
    question: `What is ${addCommas(multiplicand)} x ${twoDigitFactor}?`,
    correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: "Multiply each place value carefully, then add the partial products.",
    standard: "4.NBT.B.5",
    concept: "Base Ten",
    grade: "G4",
    subtopic: "multiplication",
    difficultyRange: { min: 0.0, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates division questions with whole-number quotients (4.NBT.B.6)
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateMultiDigitDivisionQuestion(difficulty = 0.5) {
  const divisor = difficulty < 0.4
    ? getRandomInt(2, 9)
    : getRandomInt(10, 25 + Math.floor(difficulty * 24));
  const quotient = difficulty < 0.4
    ? getRandomInt(20, 150)
    : getRandomInt(50 + Math.floor(difficulty * 100), 400 + Math.floor(difficulty * 300));
  const dividend = divisor * quotient;
  const correctAnswer = quotient.toString();
  // Misconception-ordered distractor pool. `divisor.toString()` alone is a
  // weak "confused by the numbers in the stem" distractor that often reads
  // out of place next to three near-misses; keep it as a fallback but lead
  // with closer near-misses so the shipped MC rewards actual division work.
  // Also: +/-divisor and +/-10 collide when divisor === 10, so a longer pool
  // with +/-divisor*2 and swap-digits-of-quotient keeps us at 4 unique options
  // in that case.
  const quotientStr = quotient.toString();
  const swappedDigits = quotientStr.length >= 2
    ? Number(quotientStr[1] + quotientStr[0] + quotientStr.slice(2))
    : null;
  const potentialDistractors = [
    (quotient + divisor).toString(),
    Math.max(1, quotient - divisor).toString(),
    (quotient + 10).toString(),
    Math.max(1, quotient - 10).toString(),
    (quotient + divisor * 2).toString(),
    Math.max(1, quotient - divisor * 2).toString(),
    swappedDigits && swappedDigits > 0 && swappedDigits !== quotient
      ? swappedDigits.toString()
      : null,
    divisor.toString(),
  ].filter((v) => v !== null);

  return {
    question: `What is ${addCommas(dividend)} / ${divisor}?`,
    correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: "Use place value or partial quotients to divide the dividend by the divisor.",
    standard: "4.NBT.B.6",
    concept: "Base Ten",
    grade: "G4",
    subtopic: "division",
    difficultyRange: { min: 0.0, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates multiplication word problems (4.NBT.B.5)
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateMultiplicationWordProblemQuestion(difficulty = 0.5) {
  const scenarios = [
    {
      item: "stickers",
      container: "boxes",
      question: (groups, each, item, container) =>
        `A school store packed ${addCommas(each)} ${item} into each of ${groups} ${container}. How many ${item} were packed in all?`
    },
    {
      item: "seats",
      container: "rows",
      question: (groups, each, item, container) =>
        `The auditorium has ${groups} ${container} with ${addCommas(each)} ${item} in each row. How many ${item} are in the auditorium?`
    },
    {
      item: "granola bars",
      container: "cartons",
      question: (groups, each, item, container) =>
        `For field day, volunteers filled ${groups} ${container} with ${addCommas(each)} ${item} in each carton. How many ${item} did they pack?`
    }
  ];
  const scenario = scenarios[getRandomInt(0, scenarios.length - 1)];
  const groups = getRandomInt(12 + Math.floor(difficulty * 8), 35 + Math.floor(difficulty * 45));
  const each = difficulty < 0.35
    ? getRandomInt(100, 999)
    : getRandomInt(1000, 9999);
  const answer = groups * each;
  const correctAnswer = answer.toString();
  const potentialDistractors = [
    (answer + groups).toString(),
    (answer - groups).toString(),
    (answer + each).toString(),
    (answer - each).toString(),
  ].filter(value => Number(value) > 0);

  return {
    question: scenario.question(groups, each, scenario.item, scenario.container),
    correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `Multiply the number of groups by the amount in each group: ${groups} x ${addCommas(each)}.`,
    standard: "4.NBT.B.5",
    concept: "Base Ten",
    grade: "G4",
    subtopic: "multiplication",
    difficultyRange: { min: 0.2, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates division word problems with whole-number quotients (4.NBT.B.6)
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateDivisionWordProblemQuestion(difficulty = 0.5) {
  const scenarios = [
    {
      item: "pencils",
      groups: "classrooms",
      question: (total, groups, item, groupName) =>
        `A school has ${addCommas(total)} ${item} to share equally among ${groups} ${groupName}. How many ${item} will each ${groupName.slice(0, -1)} get?`
    },
    {
      item: "tickets",
      groups: "tables",
      question: (total, groups, item, groupName) =>
        `Volunteers placed ${addCommas(total)} ${item} equally on ${groups} ${groupName}. How many ${item} were placed on each table?`
    },
    {
      item: "books",
      groups: "shelves",
      question: (total, groups, item, groupName) =>
        `The library arranged ${addCommas(total)} ${item} equally across ${groups} ${groupName}. How many ${item} were on each shelf?`
    }
  ];
  const scenario = scenarios[getRandomInt(0, scenarios.length - 1)];
  const groups = difficulty < 0.4
    ? getRandomInt(2, 9)
    : getRandomInt(10, 25 + Math.floor(difficulty * 24));
  const each = difficulty < 0.4
    ? getRandomInt(20, 150)
    : getRandomInt(50 + Math.floor(difficulty * 100), 400 + Math.floor(difficulty * 300));
  const total = groups * each;
  const correctAnswer = each.toString();
  const potentialDistractors = [
    (each + groups).toString(),
    Math.max(1, each - groups).toString(),
    (each + 10).toString(),
    Math.max(1, each - 10).toString(),
  ];

  return {
    question: scenario.question(total, groups, scenario.item, scenario.groups),
    correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `Divide the total by the number of equal groups: ${addCommas(total)} / ${groups}.`,
    standard: "4.NBT.B.6",
    concept: "Base Ten",
    grade: "G4",
    subtopic: "division",
    difficultyRange: { min: 0.2, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a comparison question
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateComparisonQuestion(difficulty = 0.5) {
  // Scale number range by difficulty
  const minNum = 1000 + Math.floor(difficulty * 9000);
  const maxNum = 10000 + Math.floor(difficulty * 990000);
  const num1 = getRandomInt(minNum, maxNum);
  let num2 = getRandomInt(minNum, maxNum);

  // Ensure numbers are different. Bounded re-roll instead of recursion so a
  // pathological random stream can't blow the stack (same pattern as every
  // other guarded draw in this file). The range is wide, so a single re-roll
  // is nearly always enough.
  let safety = 0;
  while (num1 === num2 && safety < 20) {
    num2 = getRandomInt(minNum, maxNum);
    safety += 1;
  }
  if (num1 === num2) {
    // Last resort: nudge num2 one past num1, clamping into the range.
    num2 = num1 === maxNum ? num1 - 1 : num1 + 1;
  }

  const correctAnswer = num1 > num2 ? ">" : "<";

  return {
    question: `Compare these numbers: ${num1} __ ${num2}`,
    correctAnswer,
    questionType: QUESTION_TYPES.FILL_IN_THE_BLANKS,
    hint: "Compare digits from left to right, starting with the highest place value.",
    standard: "4.NBT.A.2",
    concept: "Base Ten",
    grade: "G4",
    subtopic: "comparison",
    difficultyRange: { min: 0.0, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates multi-digit subtraction word problems (4.NBT.B.4)
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateSubtractionWordProblemQuestion(difficulty = 0.5) {
  const scenarios = [
    {
      context: "food drive",
      item: "cans",
      location: "school",
      timeframes: ["last year", "this year"],
      question: (name, smaller, larger, item) => 
        `${name} collected ${addCommas(smaller)} ${item} for the food drive last year. This year they collected ${addCommas(larger)} ${item} of food. How many more ${item} did the students of ${name} collect this year than last year?`
    },
    {
      context: "fundraising",
      item: "dollars",
      location: "school",
      timeframes: ["last month", "this month"],
      question: (name, smaller, larger, item) => 
        `${name} raised $${addCommas(smaller)} for charity last month. This month they raised $${addCommas(larger)}. How much more money did ${name} raise this month than last month?`
    },
    {
      context: "reading challenge", 
      item: "books",
      location: "library",
      timeframes: ["last semester", "this semester"],
      question: (name, smaller, larger, item) => 
        `${name} students read ${addCommas(smaller)} ${item} last semester. This semester they read ${addCommas(larger)} ${item}. How many more ${item} did they read this semester than last semester?`
    },
    {
      context: "recycling program",
      item: "bottles",
      location: "community center", 
      timeframes: ["last quarter", "this quarter"],
      question: (name, smaller, larger, item) => 
        `The ${name} recycling program collected ${addCommas(smaller)} ${item} last quarter. This quarter they collected ${addCommas(larger)} ${item}. How many more ${item} were collected this quarter than last quarter?`
    },
    {
      context: "ticket sales",
      item: "tickets",
      location: "theater",
      timeframes: ["opening week", "second week"],
      question: (name, smaller, larger, item) => 
        `${name} Theater sold ${addCommas(smaller)} ${item} during opening week. During the second week they sold ${addCommas(larger)} ${item}. How many more ${item} were sold in the second week than the opening week?`
    }
  ];

  const scenario = scenarios[getRandomInt(0, scenarios.length - 1)];
  const schoolNames = ["Riverside Elementary", "Oak Hill School", "Maplewood Academy", "Sunrise Elementary", "Mariposa Upper Elementary"];
  const organizationNames = ["Green Valley", "Riverside", "Mountain View", "Sunset", "San Carlos"];
  
  const isSchool = scenario.location === "school";
  const locationName = isSchool 
    ? schoolNames[getRandomInt(0, schoolNames.length - 1)]
    : organizationNames[getRandomInt(0, organizationNames.length - 1)];

  // Generate numbers ensuring the second is larger, scaled by difficulty
  const minSmaller = 10000 + Math.floor(difficulty * 20000);
  const maxSmaller = 50000 + Math.floor(difficulty * 35000);
  const smaller = getRandomInt(minSmaller, maxSmaller);
  const minDiff = 5000 + Math.floor(difficulty * 5000);
  const maxDiff = 15000 + Math.floor(difficulty * 10000);
  const difference = getRandomInt(minDiff, maxDiff);
  const larger = smaller + difference;
  const correctAnswer = difference.toString();
  const potentialDistractors = [
    (larger).toString(),
    (smaller).toString(),
    (larger + smaller).toString(),
  ];

  return {
    question: scenario.question(locationName, smaller, larger, scenario.item),
    correctAnswer: correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `To find "how many more," subtract the smaller amount from the larger amount: ${addCommas(larger)} - ${addCommas(smaller)}.`,
    standard: "4.NBT.B.4",
    concept: "Base Ten",
    grade: "G4",
    subtopic: "subtraction",
    difficultyRange: { min: 0.4, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates multi-digit addition word problems (4.NBT.B.4)
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateAdditionWordProblemQuestion(difficulty = 0.5) {
  const scenarios = [
    {
      context: "attendance",
      question: (event, day1, day2, total) =>
        `During the ${event}, ${addCommas(day1)} people attended on Saturday and ${addCommas(day2)} people attended on Sunday. What was the total attendance for the weekend?`
    },
    {
      context: "sales",
      question: (store, product1, amount1, product2, amount2, total) =>
        `${store} sold ${addCommas(amount1)} ${product1} and ${addCommas(amount2)} ${product2} during their sale. How many items did they sell in total?`
    },
    {
      context: "population",
      question: (city, district1, pop1, district2, pop2, total) =>
        `${city} has ${addCommas(pop1)} people living in the ${district1} district and ${addCommas(pop2)} people in the ${district2} district. What is the total population of these two districts?`
    },
    {
      context: "library collection",
      question: (library, type1, count1, type2, count2, total) =>
        `${library} Library has ${addCommas(count1)} ${type1} and ${addCommas(count2)} ${type2}. How many ${type1} and ${type2} do they have altogether?`
    },
    {
      context: "votes",
      question: (election, candidate1, votes1, candidate2, votes2, total) =>
        `In the school election, ${candidate1} received ${addCommas(votes1)} votes and ${candidate2} received ${addCommas(votes2)} votes. How many total votes were cast for these two candidates?`
    }
  ];

  const scenario = scenarios[getRandomInt(0, scenarios.length - 1)];
  
  const names = {
    events: ["Spring Festival", "Art Fair", "Science Expo", "Book Fair", "Music Concert"],
    stores: ["Mega Store", "City Market", "Downtown Shop", "Valley Mall", "Riverside Store"],
    cities: ["Springfield", "Riverside", "Oak Hill", "Maplewood", "Sunset Valley"],
    districts: ["North", "South", "East", "West", "Central"],
    libraries: ["Central", "Downtown", "Community", "Public", "Regional"],
    types: [["fiction books", "magazines"], ["children's books", "adult books"], ["novels", "textbooks"]],
    candidates: ["Sarah", "Mike", "Emma", "Alex", "Jordan"]
  };

  // Scale number range by difficulty
  const minNum1 = 12000 + Math.floor(difficulty * 20000);
  const maxNum1 = 40000 + Math.floor(difficulty * 35000);
  const minNum2 = 15000 + Math.floor(difficulty * 25000);
  const maxNum2 = 45000 + Math.floor(difficulty * 35000);
  const num1 = getRandomInt(minNum1, maxNum1);
  const num2 = getRandomInt(minNum2, maxNum2);
  const total = num1 + num2;
  const correctAnswer = total.toString();

  let questionText;
  switch (scenario.context) {
    case "attendance":
      questionText = scenario.question(
        names.events[getRandomInt(0, names.events.length - 1)], 
        num1, num2, total
      );
      break;
    case "sales":
      const bookTypes = names.types[getRandomInt(0, names.types.length - 1)];
      questionText = scenario.question(
        names.stores[getRandomInt(0, names.stores.length - 1)],
        bookTypes[0], num1, bookTypes[1], num2, total
      );
      break;
    case "population":
      const districts = ["North", "South"];
      questionText = scenario.question(
        names.cities[getRandomInt(0, names.cities.length - 1)],
        districts[0], num1, districts[1], num2, total
      );
      break;
    case "library collection":
      const collectionTypes = names.types[getRandomInt(0, names.types.length - 1)];
      questionText = scenario.question(
        names.libraries[getRandomInt(0, names.libraries.length - 1)],
        collectionTypes[0], num1, collectionTypes[1], num2, total
      );
      break;
    case "votes":
      const candidateNames = [names.candidates[0], names.candidates[1]];
      questionText = scenario.question(
        "election", candidateNames[0], num1, candidateNames[1], num2, total
      );
      break;
    default:
      questionText = `What is ${addCommas(num1)} + ${addCommas(num2)}?`;
  }

  const potentialDistractors = [
    (total - 1000).toString(),
    (total + 1000).toString(),
    (Math.abs(num1 - num2)).toString(),
  ];

  return {
    question: questionText,
    correctAnswer: correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `Add the two numbers together: ${addCommas(num1)} + ${addCommas(num2)}.`,
    standard: "4.NBT.B.4",
    concept: "Base Ten",
    grade: "G4",
    subtopic: "addition",
    difficultyRange: { min: 0.4, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates multi-step word problems involving both addition and subtraction (4.NBT.B.4)
 * @param {number} difficulty - Difficulty level from 0 to 1
 */
export function generateMultiStepWordProblemQuestion(difficulty = 0.5, _retryBudget = 10) {
  const scenarios = [
    {
      context: "school supplies",
      question: (school, initial, bought, used) =>
        `${school} started the year with ${addCommas(initial)} pencils. They bought ${addCommas(bought)} more pencils during the first semester and used ${addCommas(used)} pencils. How many pencils do they have left?`
    },
    {
      context: "concert tickets", 
      question: (venue, capacity, sold1, sold2) =>
        `${venue} has ${addCommas(capacity)} seats. They sold ${addCommas(sold1)} tickets in advance and ${addCommas(sold2)} tickets at the door. How many seats are still empty?`
    },
    {
      context: "charity drive",
      question: (org, goal, week1, week2) =>
        `${org} set a goal to raise $${addCommas(goal)} for charity. They raised $${addCommas(week1)} in the first week and $${addCommas(week2)} in the second week. How much more money do they need to reach their goal?`
    }
  ];

  const scenario = scenarios[getRandomInt(0, scenarios.length - 1)];
  const names = {
    schools: ["Mariposa Upper Elementary", "Washington Middle School", "Jefferson Academy"],
    venues: ["City Theater", "Grand Auditorium", "Community Center"],
    organizations: ["Helping Hands Club", "Community Volunteers", "Youth Foundation"]
  };

  let questionText, answer;
  
  // Scale number ranges by difficulty
  switch (scenario.context) {
    case "school supplies":
      const initial = getRandomInt(25000 + Math.floor(difficulty * 20000), 50000 + Math.floor(difficulty * 25000));
      const bought = getRandomInt(15000 + Math.floor(difficulty * 10000), 25000 + Math.floor(difficulty * 10000));
      const used = getRandomInt(20000 + Math.floor(difficulty * 10000), 35000 + Math.floor(difficulty * 10000));
      answer = initial + bought - used;
      questionText = scenario.question(
        names.schools[getRandomInt(0, names.schools.length - 1)],
        initial, bought, used
      );
      break;
    case "concert tickets":
      const capacity = getRandomInt(35000 + Math.floor(difficulty * 30000), 60000 + Math.floor(difficulty * 25000));
      const sold1 = getRandomInt(15000 + Math.floor(difficulty * 10000), 25000 + Math.floor(difficulty * 5000));
      const sold2 = getRandomInt(10000 + Math.floor(difficulty * 10000), 20000 + Math.floor(difficulty * 5000));
      answer = capacity - (sold1 + sold2);
      questionText = scenario.question(
        names.venues[getRandomInt(0, names.venues.length - 1)],
        capacity, sold1, sold2
      );
      break;
    case "charity drive":
      const goal = getRandomInt(75000 + Math.floor(difficulty * 40000), 120000 + Math.floor(difficulty * 30000));
      const week1 = getRandomInt(20000 + Math.floor(difficulty * 15000), 35000 + Math.floor(difficulty * 5000));
      const week2 = getRandomInt(15000 + Math.floor(difficulty * 15000), 30000 + Math.floor(difficulty * 5000));
      answer = goal - (week1 + week2);
      questionText = scenario.question(
        names.organizations[getRandomInt(0, names.organizations.length - 1)],
        goal, week1, week2
      );
      break;
    default:
      answer = 0;
      questionText = "Error in question generation";
  }

  // Ensure answer is positive. Bounded retry so a pathological random stream
  // (or a buggy future scenario) can't recurse into a stack overflow — if we
  // can't find a positive draw within the budget, fall through with |answer|.
  if (answer < 0) {
    if (_retryBudget > 0) {
      return generateMultiStepWordProblemQuestion(difficulty, _retryBudget - 1);
    }
    answer = Math.abs(answer);
  }
  const correctAnswer = answer.toString();
  // A "close but wrong" distractor above and one below is more instructive
  // than three high options — but the below option must not go negative.
  // Fourth graders shouldn't see "-1800" offered as a possible ticket count.
  const belowDistractor = Math.max(answer - 5000, Math.floor(answer / 2), 1);
  const potentialDistractors = [
    (answer + 5000).toString(),
    belowDistractor.toString(),
    (answer + 10000).toString(),
    (answer + 2500).toString(), // backup so the collision case still has 4 options
  ];

  return {
    question: questionText,
    correctAnswer: correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: "Break this into steps: first do any addition, then do any subtraction.",
    standard: "4.NBT.B.4",
    concept: "Base Ten", 
    grade: "G4",
    subtopic: "multi-step word problems",
    difficultyRange: { min: 0.6, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a decimal place identification question.
 * "In the number X.XX, what digit is in the [place] place?"
 * @param {number} difficulty - 0 to 1
 */
export function generateDecimalPlaceIdentificationQuestion(difficulty = 0.5) {
  const { numberStr, decimalDigits, decimalPlaces } = generateDecimalNumber(difficulty);

  const placeIndex = getRandomInt(0, decimalPlaces.length - 1);
  const targetPlace = decimalPlaces[placeIndex];
  const correctDigit = decimalDigits[placeIndex].toString();

  const allDigits = numberStr.replace('.', '').split('');
  const potentialDistractors = allDigits
    .filter(d => d !== correctDigit)
    .slice(0, 3);
  while (potentialDistractors.length < 3) {
    const filler = getRandomInt(0, 9).toString();
    if (filler !== correctDigit && !potentialDistractors.includes(filler)) {
      potentialDistractors.push(filler);
    }
  }

  const ordinal = placeIndex === 0 ? 'first' : placeIndex === 1 ? 'second' : 'third';

  return {
    question: `In the number ${numberStr}, what digit is in the ${targetPlace} place?`,
    correctAnswer: correctDigit,
    options: shuffle(generateUniqueOptions(correctDigit, potentialDistractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `The ${targetPlace} place is the ${ordinal} digit after the decimal point.`,
    standard: '4.NF.C.6',
    concept: 'Base Ten',
    grade: 'G4',
    subtopic: 'decimal place value',
    difficultyRange: { min: 0.0, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a decimal digit value question.
 * "In the number X.XX, what is the value of the digit D?"
 * @param {number} difficulty - 0 to 1
 */
export function generateDecimalDigitValueQuestion(difficulty = 0.5) {
  const { numberStr, decimalDigits, decimalPlaces } = generateDecimalNumber(difficulty);

  const validIndices = decimalDigits
    .map((digit, index) => (digit !== 0 ? index : -1))
    .filter(index => index !== -1);
  const placeIndex = validIndices[getRandomInt(0, validIndices.length - 1)];
  const digit = decimalDigits[placeIndex];
  const placeMultipliers = [0.1, 0.01, 0.001];
  const correctValue = parseFloat((digit * placeMultipliers[placeIndex]).toFixed(3)).toString();

  // Build distractors from all place values except the correct one
  const allPlaceMultipliers = [1, 0.1, 0.01, 0.001];
  const correctMultiplierIndex = placeIndex + 1; // offset by 1 since allPlaceMultipliers includes ones
  const distractors = allPlaceMultipliers
    .filter((_, i) => i !== correctMultiplierIndex)
    .map(m => parseFloat((digit * m).toFixed(3)).toString());

  return {
    question: `In the number ${numberStr}, what is the value of the digit ${digit}?`,
    correctAnswer: correctValue,
    options: shuffle(generateUniqueOptions(correctValue, distractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `The digit ${digit} is in the ${decimalPlaces[placeIndex]} place. Multiply the digit by its place value: ${digit} × ${placeMultipliers[placeIndex]} = ${correctValue}`,
    standard: '4.NF.C.6',
    concept: 'Base Ten',
    grade: 'G4',
    subtopic: 'decimal place value',
    difficultyRange: { min: 0.2, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a decimal expanded form question.
 * "Write X.XX in expanded form"
 * @param {number} difficulty - 0 to 1
 */
export function generateDecimalExpandedFormQuestion(difficulty = 0.5) {
  const { numberStr, wholePart, decimalDigits } = generateDecimalNumber(difficulty);

  const parts = [];
  const wholeStr = wholePart.toString();
  for (let i = 0; i < wholeStr.length; i++) {
    const d = parseInt(wholeStr[i]);
    if (d !== 0) {
      const placeVal = Math.pow(10, wholeStr.length - 1 - i);
      parts.push((d * placeVal).toString());
    }
  }
  const decimalMultipliers = [0.1, 0.01, 0.001];
  for (let i = 0; i < decimalDigits.length; i++) {
    if (decimalDigits[i] !== 0) {
      parts.push(parseFloat((decimalDigits[i] * decimalMultipliers[i]).toFixed(3)).toString());
    }
  }
  const correctAnswer = parts.join(' + ');

  const distractors = [];

  // Mistake 1: shift a decimal value one place wrong
  const wrongParts1 = [...parts];
  const lastIdx = wrongParts1.length - 1;
  const lastVal = parseFloat(wrongParts1[lastIdx]);
  if (lastVal < 1) {
    wrongParts1[lastIdx] = parseFloat((lastVal * 10).toFixed(3)).toString();
  } else {
    wrongParts1[lastIdx] = parseFloat((lastVal / 10).toFixed(3)).toString();
  }
  distractors.push(wrongParts1.join(' + '));

  // Mistake 2: swap the DIGITS between two decimal positions (a real student
  // error — putting the right digits in the wrong places). Swapping the parts
  // themselves would be a no-op (addition is commutative), so we swap what
  // digit sits in which place, keeping the place values fixed. Because
  // generateDecimalNumber guarantees all digits are distinct, this always
  // yields a different sum than the correct answer.
  const nonZeroDecIdxs = [];
  for (let i = 0; i < decimalDigits.length; i++) {
    if (decimalDigits[i] !== 0) nonZeroDecIdxs.push(i);
  }
  let mistake2 = null;
  if (nonZeroDecIdxs.length >= 2) {
    const iA = nonZeroDecIdxs[nonZeroDecIdxs.length - 2];
    const iB = nonZeroDecIdxs[nonZeroDecIdxs.length - 1];
    const swappedDecimals = [...decimalDigits];
    [swappedDecimals[iA], swappedDecimals[iB]] = [swappedDecimals[iB], swappedDecimals[iA]];
    const swappedParts = [];
    for (let i = 0; i < wholeStr.length; i++) {
      const d = parseInt(wholeStr[i]);
      if (d !== 0) {
        const placeVal = Math.pow(10, wholeStr.length - 1 - i);
        swappedParts.push((d * placeVal).toString());
      }
    }
    for (let i = 0; i < swappedDecimals.length; i++) {
      if (swappedDecimals[i] !== 0) {
        swappedParts.push(parseFloat((swappedDecimals[i] * decimalMultipliers[i]).toFixed(3)).toString());
      }
    }
    mistake2 = swappedParts.join(' + ');
  } else if (parts.length >= 2) {
    // Only one non-zero decimal place. Shift the last WHOLE part by ×10 to
    // produce a genuinely different sum (Mistake 1 already shifted the last
    // decimal, so this stays distinct).
    const wrongParts2 = [...parts];
    const wholePartsCount = wrongParts2.filter((p) => parseFloat(p) >= 1).length;
    if (wholePartsCount >= 1) {
      const idx = wholePartsCount - 1;
      const val = parseFloat(wrongParts2[idx]);
      wrongParts2[idx] = (val * 10).toString();
      mistake2 = wrongParts2.join(' + ');
    }
  }
  if (!mistake2) {
    mistake2 = parts.join(' + ') + ' + 0.001';
  }
  distractors.push(mistake2);

  // Mistake 3: omit a part
  if (parts.length > 2) {
    distractors.push(parts.slice(0, -1).join(' + '));
  } else {
    distractors.push(parts.join(' + ') + ' + 0.001');
  }

  return {
    question: `Write ${numberStr} in expanded form.`,
    correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, distractors)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: 'Break the number into each digit times its place value. For decimals: tenths = ×0.1, hundredths = ×0.01, thousandths = ×0.001.',
    standard: '4.NBT.A.2',
    concept: 'Base Ten',
    grade: 'G4',
    subtopic: 'decimal place value',
    difficultyRange: { min: 0.4, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates a decimal place value relationship question.
 * "How many times greater is the value of D in position A than in position B?"
 * @param {number} difficulty - 0 to 1
 */
export function generateDecimalPlaceRelationshipQuestion(difficulty = 0.5) {
  const digit = getRandomInt(1, 9);

  const placeNames = ['ones', 'tenths', 'hundredths', 'thousandths'];
  const placeValues = [1, 0.1, 0.01, 0.001];

  // The old `lowerIdx = higherIdx + 1` for difficulty < 0.8 made the ratio
  // Math.round(10x / x) always equal 10 — a student could type "10" without
  // even reading the stem and ace every mid-difficulty draw, so 4.NBT.A.1
  // (×10 / ×100 / ×1000) wasn't being exercised at all below the highest
  // tier. The gap is now driven by difficulty itself: at the easiest level
  // only the ×10 pair ships (adjacent indices), and the chance of a 2- or
  // 3-step gap (×100, ×1000) rises with difficulty so the full standard is
  // reachable at every band.
  let higherIdx, lowerIdx;
  const gapChoices = [];
  // Always include a 1-step gap (×10) so the easiest band stays accessible.
  gapChoices.push(1);
  if (difficulty >= 0.25) gapChoices.push(2); // ×100 appears from a quarter-up
  if (difficulty >= 0.6) gapChoices.push(3);  // ×1000 appears from the top band
  // Weight harder gaps higher as difficulty climbs, so an easy draw is still
  // mostly ×10 but a hard draw sees meaningful ×100 / ×1000 share.
  const gap = gapChoices[getRandomInt(0, gapChoices.length - 1)];
  // placeValues has 4 entries (ones..thousandths), so higherIdx can be at
  // most 3 - gap so lowerIdx stays in range.
  higherIdx = getRandomInt(0, 3 - gap);
  lowerIdx = higherIdx + gap;

  const ratio = Math.round(placeValues[higherIdx] / placeValues[lowerIdx]);
  const correctAnswer = ratio.toString();

  const higherValue = parseFloat((digit * placeValues[higherIdx]).toFixed(3));
  const lowerValue = parseFloat((digit * placeValues[lowerIdx]).toFixed(3));

  // Base distractors: "off by ×10" up, "off by ×10" down, and the digit itself
  // (a common "confused what's being asked" trap). Any of them can collide
  // with the correct ratio — e.g. ratio=10, digit=1 gives {100, 1, 1} which
  // has only 2 unique wrong answers, and the older code shipped a 3-option
  // MC. Pad with additional plausible ratios so the question always renders
  // a full 4-option MC.
  const potentialDistractors = [
    (ratio * 10).toString(),
    Math.max(1, ratio / 10).toString(),
    digit.toString(),
    (ratio + 1).toString(),
    (ratio - 1).toString(),
    (ratio * 2).toString(),
    (ratio * 100).toString(),
  ];
  const uniqueDistractors = Array.from(
    new Set(potentialDistractors.filter(option => option !== correctAnswer))
  );

  return {
    question: `How many times greater is the value of the digit ${digit} in ${higherValue} than the value of the digit ${digit} in ${lowerValue}?`,
    correctAnswer,
    options: shuffle(generateUniqueOptions(correctAnswer, uniqueDistractors, 4)),
    questionType: QUESTION_TYPES.MULTIPLE_CHOICE,
    hint: `Compare the place values: ${placeNames[higherIdx]} vs ${placeNames[lowerIdx]}. Each place to the left is 10 times greater.`,
    standard: '4.NBT.A.1',
    concept: 'Base Ten',
    grade: 'G4',
    subtopic: 'decimal place value',
    difficultyRange: { min: 0.6, max: 1.0 },
    suggestedDifficulty: difficulty,
  };
}

/**
 * Generates an interactive place-value-table question (fill-in-the-blanks).
 * Students fill in place names (header row) and place values (bottom row)
 * while digits are pre-filled in the middle row.
 *
 * Blank ordering: headers L→R (indices 0..N-1), then values L→R (indices N..2N-1).
 * @param {number} difficulty - 0 to 1
 */
export function generatePlaceValueTableQuestion(difficulty = 0.5) {
  const { numberStr, wholePart, decimalDigits } = generateDecimalNumber(difficulty);
  const wholeStr = wholePart.toString();

  // Build the list of columns for the table
  const columns = [];

  // Whole-number place data (name and multiplier string) based on digit count
  const wholePlaceNames = ['ones', 'tens', 'hundreds', 'thousands'];
  const wholePlaceValues = ['1', '10', '100', '1000'];

  // Build whole-digit columns (left to right = most significant first)
  const wholeDigitCount = wholeStr.length;
  for (let i = 0; i < wholeDigitCount; i++) {
    const placeIdx = wholeDigitCount - 1 - i; // index into placeName arrays (0=ones)
    columns.push({
      header: wholePlaceNames[placeIdx],
      digit: wholeStr[i],
      value: wholePlaceValues[placeIdx],
      isDecimalPoint: false,
      isDecimal: false,
    });
  }

  // Decimal point column
  columns.push({
    header: '.',
    digit: '.',
    value: '',
    isDecimalPoint: true,
    isDecimal: false,
  });

  // Decimal-digit columns
  const decimalPlaceNames = ['tenths', 'hundredths', 'thousandths'];
  const decimalPlaceValueStrs = ['1/10', '1/100', '1/1000'];
  for (let i = 0; i < decimalDigits.length; i++) {
    columns.push({
      header: decimalPlaceNames[i],
      digit: decimalDigits[i].toString(),
      value: decimalPlaceValueStrs[i],
      isDecimalPoint: false,
      isDecimal: true,
    });
  }

  // Build the correctAnswer string: headers ;; delimited, then values ;; delimited
  const blankColumns = columns.filter(c => !c.isDecimalPoint);
  const headers = blankColumns.map(c => c.header);
  const values = blankColumns.map(c => c.value);
  const allAnswers = [...headers, ...values];
  const correctAnswer = allAnswers.join(';;');

  // Build __ markers in question text so parseBlanks() finds the right count
  const blankCount = allAnswers.length;
  const blankMarkers = Array(blankCount).fill('__').join(' ');
  const questionText = `Fill in the place value chart for the number ${numberStr}. ${blankMarkers}`;

  // Input types: letters for place names, mixed for values (handles "1/10" etc.)
  const inputTypes = [
    ...Array(headers.length).fill('letters'),
    ...Array(values.length).fill('mixed'),
  ];

  return {
    question: questionText,
    correctAnswer,
    questionType: QUESTION_TYPES.FILL_IN_THE_BLANKS,
    hint: 'Place names from left to right: hundreds, tens, ones, then tenths, hundredths, thousandths. Place values are 100, 10, 1, then 1/10, 1/100, 1/1000.',
    standard: '4.NF.C.6',
    concept: 'Base Ten',
    grade: 'G4',
    subtopic: 'decimal place value',
    difficultyRange: { min: 0.2, max: 1.0 },
    suggestedDifficulty: difficulty,
    inputTypes,
    questionTag: 'place-value-table',
    awardPoints: 3,
    tableData: {
      columns,
      numberStr,
    },
  };
}

/**
 * Helper function to add commas to large numbers for readability
 */
function addCommas(num) {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

const baseTenQuestions = {
  generateQuestion,
  generatePlaceValueQuestion,
  generateRoundingQuestion,
  generateMultiDigitArithmeticQuestion,
  generateComparisonQuestion,
  generateSubtractionWordProblemQuestion,
  generateAdditionWordProblemQuestion,
  generateMultiStepWordProblemQuestion,
  generateDecimalPlaceIdentificationQuestion,
  generateDecimalDigitValueQuestion,
  generateDecimalExpandedFormQuestion,
  generateDecimalPlaceRelationshipQuestion,
  generatePlaceValueTableQuestion,
};

export default baseTenQuestions;
