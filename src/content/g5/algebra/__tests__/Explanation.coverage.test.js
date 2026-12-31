import fs from 'fs';
import path from 'path';

const explanationSrc = fs.readFileSync(
  path.join(__dirname, '..', 'Explanation.js'),
  'utf8'
);

// Pins that every subtopic the manifest declares has a visible section in the
// Explanation. A refactor that silently deletes one (e.g. "Growing patterns")
// now fails here.
describe('G5 algebra Explanation: covers every declared subtopic', () => {
  it('teaches variables', () => {
    expect(explanationSrc).toMatch(/What is a variable/i);
  });

  it('teaches evaluating expressions', () => {
    expect(explanationSrc).toMatch(/Evaluating expressions/i);
  });

  it('teaches one-step equations', () => {
    expect(explanationSrc).toMatch(/Solving one-step equations/i);
  });

  it('teaches input-output tables (number machines)', () => {
    expect(explanationSrc).toMatch(/Number machines|input\s*→\s*output|input output/i);
  });

  it('teaches growing patterns', () => {
    expect(explanationSrc).toMatch(/Growing patterns/i);
  });
});
