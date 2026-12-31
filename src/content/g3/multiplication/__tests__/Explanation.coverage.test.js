import fs from 'fs';
import path from 'path';

const explanationSrc = fs.readFileSync(
  path.join(__dirname, '..', 'Explanation.js'),
  'utf8'
);

// Pins that every subtopic the manifest declares has a visible section in the
// Explanation. A refactor that silently drops one (e.g. "Fact Families") now
// fails here.
describe('G3 multiplication Explanation: covers every declared subtopic', () => {
  it('teaches basic multiplication', () => {
    expect(explanationSrc).toMatch(/What is Multiplication/i);
  });

  it('teaches skip counting', () => {
    expect(explanationSrc).toMatch(/Skip Counting/i);
  });

  it('teaches arrays and groups', () => {
    expect(explanationSrc).toMatch(/Arrays and Groups/i);
  });

  it('teaches word problems', () => {
    expect(explanationSrc).toMatch(/Word Problems/i);
  });

  it('teaches fact families', () => {
    expect(explanationSrc).toMatch(/Fact Families/i);
  });
});
