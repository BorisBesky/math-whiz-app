import fs from 'fs';
import path from 'path';

const explanationSrc = fs.readFileSync(
  path.join(__dirname, '..', 'Explanation.js'),
  'utf8'
);

describe('G5 operations-algebraic-thinking Explanation: covers every declared subtopic', () => {
  it('teaches order of operations', () => {
    expect(explanationSrc).toMatch(/Order of operations/i);
  });

  it('teaches writing expressions from words', () => {
    expect(explanationSrc).toMatch(/Writing expressions/i);
  });

  it('teaches interpreting expressions', () => {
    expect(explanationSrc).toMatch(/Interpreting expressions/i);
  });

  it('teaches prime factorization', () => {
    expect(explanationSrc).toMatch(/Prime factorization/i);
  });

  it('teaches numerical patterns (two patterns at once)', () => {
    expect(explanationSrc).toMatch(/Two patterns at once|Numerical patterns/i);
  });
});
