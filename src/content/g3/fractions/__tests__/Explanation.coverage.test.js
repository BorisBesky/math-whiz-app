import fs from 'fs';
import path from 'path';

const explanationSrc = fs.readFileSync(
  path.join(__dirname, '..', 'Explanation.js'),
  'utf8'
);

// Pins that every subtopic the manifest declares has a visible section in the
// Explanation. A future refactor that silently deletes one (e.g. drops
// "Simplifying Fractions") now fails here.
describe('G3 fractions Explanation: covers every declared subtopic', () => {
  it('teaches equivalent fractions', () => {
    expect(explanationSrc).toMatch(/Equivalent Fractions/i);
  });

  it('teaches comparing fractions', () => {
    expect(explanationSrc).toMatch(/Comparing Fractions/i);
  });

  it('teaches adding fractions', () => {
    expect(explanationSrc).toMatch(/Adding Fractions/i);
  });

  it('teaches subtracting fractions', () => {
    expect(explanationSrc).toMatch(/Subtracting Fractions/i);
  });

  it('teaches simplifying fractions', () => {
    expect(explanationSrc).toMatch(/Simplifying Fractions/i);
  });
});
