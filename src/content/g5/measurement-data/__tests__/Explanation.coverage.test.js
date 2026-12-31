import fs from 'fs';
import path from 'path';

const explanationSrc = fs.readFileSync(
  path.join(__dirname, '..', 'Explanation.js'),
  'utf8'
);

describe('G5 measurement-data Explanation: covers every declared subtopic', () => {
  it('teaches unit conversions', () => {
    expect(explanationSrc).toMatch(/Converting units|Unit conversions/i);
  });

  it('teaches line plots', () => {
    expect(explanationSrc).toMatch(/Line plots/i);
  });

  it('teaches the "what is volume" concept', () => {
    expect(explanationSrc).toMatch(/What is volume/i);
  });

  it('teaches volume of rectangular prisms via formula', () => {
    expect(explanationSrc).toMatch(/volume formula/i);
  });

  it('teaches additive volume', () => {
    expect(explanationSrc).toMatch(/Volume is additive|additive volume/i);
  });

  it('teaches composite prisms', () => {
    expect(explanationSrc).toMatch(/Composite prisms/i);
  });
});
