
const { isNumericQuestion, isFillInTheBlanksQuestion, isFractionAnswer, normalizeNumericAnswer, normalizeMathExpression, validateFillInAnswers } = require('../answer-helpers');

describe('isNumericQuestion', () => {
  test('returns true for numeric question with options', () => {
    const question = {
      correctAnswer: '3.74',
      options: ['3.74', '3.75', '3.76']
    };
    expect(isNumericQuestion(question)).toBe(true);
  });

  test('returns false if options contain non-numeric', () => {
    const question = {
      correctAnswer: '3.74',
      options: ['3.74', 'apple', '3.76']
    };
    expect(isNumericQuestion(question)).toBe(false);
  });

  test('returns true for numeric question WITHOUT options (The Fix)', () => {
    const question = {
      correctAnswer: '3.74'
      // no options
    };
    expect(isNumericQuestion(question)).toBe(true);
  });

  test('returns true for fraction question WITHOUT options', () => {
    const question = {
      correctAnswer: '5/12'
      // no options
    };
    expect(isNumericQuestion(question)).toBe(true);
  });

  test('returns true when all options are fractions', () => {
    const question = {
      correctAnswer: '5/12',
      options: ['5/12', '4/12', '7/12']
    };
    expect(isNumericQuestion(question)).toBe(true);
  });
  
  test('returns true for negative numbers', () => {
    const question = {
      correctAnswer: '-5.2'
    };
    expect(isNumericQuestion(question)).toBe(true);
  });

  test('returns false for non-numeric answer without options', () => {
    const question = {
      correctAnswer: 'two'
    };
    expect(isNumericQuestion(question)).toBe(false);
  });

  test('returns false for "factors" subtopic even if numeric', () => {
    const question = {
      correctAnswer: '3',
      subtopic: 'factors',
      options: ['1', '2', '3']
    };
    expect(isNumericQuestion(question)).toBe(false);
  });

  test('returns false for null/undefined', () => {
    expect(isNumericQuestion(null)).toBe(false);
    expect(isNumericQuestion(undefined)).toBe(false);
  });
});

describe('isFractionAnswer', () => {
  test('detects simple fractions', () => {
    expect(isFractionAnswer('5/12')).toBe(true);
    expect(isFractionAnswer('-3/4')).toBe(true);
    expect(isFractionAnswer(' 10 / 24 ')).toBe(true);
  });

  test('rejects zero denominators and non-fractions', () => {
    expect(isFractionAnswer('1/0')).toBe(false);
    expect(isFractionAnswer('3.5')).toBe(false);
    expect(isFractionAnswer('five/twelve')).toBe(false);
  });
});

describe('normalizeNumericAnswer', () => {
  test('removes commas from numbers', () => {
    expect(normalizeNumericAnswer('4,700')).toBe('4700');
    expect(normalizeNumericAnswer('1,234,567')).toBe('1234567');
  });

  test('normalizes decimals', () => {
    expect(normalizeNumericAnswer('4700.0')).toBe('4700');
    expect(normalizeNumericAnswer('3.14000')).toBe('3.14');
  });

  test('handles negative numbers', () => {
    expect(normalizeNumericAnswer('-4,700')).toBe('-4700');
    expect(normalizeNumericAnswer('-4700.0')).toBe('-4700');
  });

  test('removes leading zeros', () => {
    expect(normalizeNumericAnswer('007')).toBe('7');
    expect(normalizeNumericAnswer('000')).toBe('0');
  });

  test('handles empty and invalid input', () => {
    expect(normalizeNumericAnswer('')).toBe('');
    expect(normalizeNumericAnswer(null)).toBe('');
    expect(normalizeNumericAnswer('abc')).toBe('abc');
  });

  test('preserves decimal precision', () => {
    expect(normalizeNumericAnswer('3.14159')).toBe('3.14159');
  });

  test('normalizes equivalent fractions', () => {
    expect(normalizeNumericAnswer('10/24')).toBe('5/12');
    expect(normalizeNumericAnswer(' 6 / 3 ')).toBe('2');
    expect(normalizeNumericAnswer('-2/4')).toBe('-1/2');
    expect(normalizeNumericAnswer('2/-4')).toBe('-1/2');
  });
});

describe('normalizeMathExpression', () => {
  test('standardizes multiplication symbols', () => {
    expect(normalizeMathExpression('63 × 9 = 567')).toBe('63 x 9 = 567');
    expect(normalizeMathExpression('63 * 9 = 567')).toBe('63 x 9 = 567');
    expect(normalizeMathExpression('63x9=567')).toBe('63 x 9 = 567');
  });

  test('standardizes division symbols', () => {
    expect(normalizeMathExpression('42 ÷ 6 = 7')).toBe('42 / 6 = 7');
    expect(normalizeMathExpression('42/6=7')).toBe('42 / 6 = 7');
  });

  test('normalizes whitespace around operators', () => {
    expect(normalizeMathExpression('63×9=567')).toBe('63 x 9 = 567');
    expect(normalizeMathExpression('63  ×  9  =  567')).toBe('63 x 9 = 567');
  });

  test('handles empty and invalid input', () => {
    expect(normalizeMathExpression('')).toBe('');
    expect(normalizeMathExpression(null)).toBe('');
    expect(normalizeMathExpression('   ')).toBe('');
  });

  test('removes thousands-separator commas from numbers', () => {
    expect(normalizeMathExpression('2,141 x 4 = 8,564')).toBe('2141 x 4 = 8564');
  });
});

describe('validateFillInAnswers', () => {
  test('validates numeric answers with normalization', () => {
    const userAnswers = ['4,700', '4700.0', '007'];
    const correctAnswers = ['4700', '4700', '7'];
    const inputTypes = ['numeric', 'numeric', 'numeric'];
    
    const result = validateFillInAnswers(userAnswers, correctAnswers, inputTypes);
    expect(result.allCorrect).toBe(true);
    expect(result.results).toEqual([true, true, true]);
  });

  test('validates mixed numeric and text answers', () => {
    const userAnswers = ['4,700', '63 × 9 = 567'];
    const correctAnswers = ['4700', '63 x 9 = 567'];
    const inputTypes = ['numeric', 'letters'];
    
    const result = validateFillInAnswers(userAnswers, correctAnswers, inputTypes);
    expect(result.allCorrect).toBe(true);
    expect(result.results).toEqual([true, true]);
  });

  test('normalizes mathematical symbols in text answers', () => {
    const userAnswers = ['63 x 9 = 567', '2,141 × 4 = 8,564'];
    const correctAnswers = ['63 × 9 = 567', '2,141 x 4 = 8,564'];
    const inputTypes = ['letters', 'letters'];
    
    const result = validateFillInAnswers(userAnswers, correctAnswers, inputTypes);
    expect(result.allCorrect).toBe(true);
    expect(result.results).toEqual([true, true]);
  });

  test('case-insensitive for non-numeric answers', () => {
    const userAnswers = ['HELLO', 'WORLD'];
    const correctAnswers = ['hello', 'World'];
    const inputTypes = ['letters', 'letters'];
    
    const result = validateFillInAnswers(userAnswers, correctAnswers, inputTypes);
    expect(result.allCorrect).toBe(true);
    expect(result.results).toEqual([true, true]);
  });

  test('handles mismatched lengths', () => {
    const userAnswers = ['answer'];
    const correctAnswers = ['answer1', 'answer2'];
    
    const result = validateFillInAnswers(userAnswers, correctAnswers);
    expect(result.allCorrect).toBe(false);
    expect(result.results).toEqual([]);
  });

  test('handles empty inputTypes', () => {
    const userAnswers = ['HELLO'];
    const correctAnswers = ['hello'];
    
    const result = validateFillInAnswers(userAnswers, correctAnswers);
    expect(result.allCorrect).toBe(true);
    expect(result.results).toEqual([true]);
  });
});

describe('isFillInTheBlanksQuestion', () => {
  test('returns true when questionType is explicitly fill-in-the-blanks', () => {
    const q = {
      question: 'What comes next? 2, 4, 6, __',
      questionType: 'fill-in-the-blanks',
      correctAnswer: '8',
    };
    expect(isFillInTheBlanksQuestion(q)).toBe(true);
  });

  test('returns true for legacy data with blanks and no explicit questionType', () => {
    // Legacy question-bank docs sometimes shipped without a questionType field;
    // the underscore fallback keeps those rendering as fill-in-blanks.
    const q = {
      question: 'What comes next? 2, 4, 6, __',
      correctAnswer: '8',
    };
    expect(isFillInTheBlanksQuestion(q)).toBe(true);
  });

  test('does NOT override explicit multiple-choice with underscore placeholders', () => {
    // Regression guard for the fact-family bug: `4 × __ = 20` is MULTIPLE_CHOICE
    // (options: 4,5,6,7) and used to be routed through the fill-in UI because of
    // the `__` in the prompt, losing the MC options entirely.
    const mc = {
      question: '4 × __ = 20. What number goes in the blank?',
      questionType: 'multiple-choice',
      correctAnswer: '5',
      options: ['4', '5', '6', '7'],
    };
    expect(isFillInTheBlanksQuestion(mc)).toBe(false);
  });

  test('does NOT override comparison MC with ___ placeholder', () => {
    // g3/g4 fractions and g5 base-ten emit comparison MCs like "3/4 ___ 5/6"
    // with options ['<', '>', '='].
    const comparisons = [
      { question: 'Which symbol makes this true? 3/8 ___ 5/8', questionType: 'multiple-choice', correctAnswer: '<', options: ['<', '>', '='] },
      { question: 'Compare these fractions: 3/4 ___ 5/6', questionType: 'multiple-choice', correctAnswer: '<', options: ['<', '>', '='] },
      { question: 'Which symbol makes this true? 0.45 __ 0.405', questionType: 'multiple-choice', correctAnswer: '>', options: ['>', '<', '='] },
    ];
    comparisons.forEach(q => {
      expect(isFillInTheBlanksQuestion(q)).toBe(false);
    });
  });

  test('does NOT override explicit numeric or drawing types with underscores', () => {
    const numeric = {
      question: 'Use __ to represent the missing value. 4 + x = 10. What is x?',
      questionType: 'numeric',
      correctAnswer: '6',
    };
    const drawing = {
      question: 'Draw a line segment of length __ cm.',
      questionType: 'drawing',
    };
    expect(isFillInTheBlanksQuestion(numeric)).toBe(false);
    expect(isFillInTheBlanksQuestion(drawing)).toBe(false);
  });

  test('handles null/undefined/empty gracefully (does not throw, returns falsy)', () => {
    expect(isFillInTheBlanksQuestion(null)).toBeFalsy();
    expect(isFillInTheBlanksQuestion(undefined)).toBeFalsy();
    expect(isFillInTheBlanksQuestion({})).toBeFalsy();
    expect(isFillInTheBlanksQuestion({ question: '' })).toBeFalsy();
  });
});
