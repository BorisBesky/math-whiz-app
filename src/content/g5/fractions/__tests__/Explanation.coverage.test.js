import fs from 'fs';
import path from 'path';

const explanationSrc = fs.readFileSync(
  path.join(__dirname, '..', 'Explanation.js'),
  'utf8'
);

describe('G5 fractions Explanation: covers every declared subtopic', () => {
  it('teaches adding and subtracting with unlike denominators', () => {
    expect(explanationSrc).toMatch(/Unlike denominators/i);
  });

  it('teaches benchmark estimation', () => {
    expect(explanationSrc).toMatch(/benchmark/i);
  });

  it('teaches mixed numbers', () => {
    expect(explanationSrc).toMatch(/Mixed numbers/i);
  });

  it('teaches fraction as division', () => {
    expect(explanationSrc).toMatch(/fraction IS division|fraction as division/i);
  });

  it('teaches multiplying fractions', () => {
    expect(explanationSrc).toMatch(/Multiplying fractions/i);
  });

  it('teaches multiplication as scaling', () => {
    expect(explanationSrc).toMatch(/Scaling/i);
  });

  it('teaches dividing unit fractions', () => {
    expect(explanationSrc).toMatch(/Dividing with unit fractions|unit fractions/i);
  });
});
