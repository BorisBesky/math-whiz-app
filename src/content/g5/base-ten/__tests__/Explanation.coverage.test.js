import fs from 'fs';
import path from 'path';

const explanationSrc = fs.readFileSync(
  path.join(__dirname, '..', 'Explanation.js'),
  'utf8'
);

// Pins that every subtopic the manifest declares has a visible section in the
// Explanation. Comparing and rounding decimals used to share one thin H2 — the
// split is now locked in by two separate assertions so a merge-back fails.
describe('G5 base-ten Explanation: covers every declared subtopic', () => {
  it('teaches decimal place value', () => {
    expect(explanationSrc).toMatch(/Decimal place value/i);
  });

  it('teaches expanded form (three ways to write the same number)', () => {
    // The H2 heading is "Three ways to write the same number" and the body
    // explicitly uses the phrase "Expanded form".
    expect(explanationSrc).toMatch(/Expanded form/i);
  });

  it('teaches powers of ten', () => {
    expect(explanationSrc).toMatch(/Powers of ten/i);
  });

  it('teaches comparing decimals as its own section', () => {
    expect(explanationSrc).toMatch(/<h2[^>]*>[^<]*Comparing decimals/i);
  });

  it('teaches rounding decimals as its own section', () => {
    expect(explanationSrc).toMatch(/<h2[^>]*>[^<]*Rounding decimals/i);
  });

  it('teaches multi-digit multiplication', () => {
    expect(explanationSrc).toMatch(/Multiplying big numbers|Multi-digit multiplication/i);
  });

  it('teaches division with two-digit divisors', () => {
    expect(explanationSrc).toMatch(/two-digit|Dividing by two-digit/i);
  });

  it('teaches decimal operations', () => {
    expect(explanationSrc).toMatch(/Decimal arithmetic|Decimal operations/i);
  });
});
