import fs from 'fs';
import path from 'path';

const explanationSrc = fs.readFileSync(
  path.join(__dirname, '..', 'Explanation.js'),
  'utf8'
);

describe('G3 measurement-data Explanation: covers every declared subtopic', () => {
  it('teaches area', () => {
    expect(explanationSrc).toMatch(/Area\s*-\s*Space Inside/i);
    expect(explanationSrc).toMatch(/square units/i);
  });

  it('teaches perimeter', () => {
    expect(explanationSrc).toMatch(/Perimeter\s*-\s*Distance Around/i);
  });

  it('teaches volume', () => {
    expect(explanationSrc).toMatch(/Volume\s*-\s*Space Inside 3D/i);
    expect(explanationSrc).toMatch(/cubic units/i);
  });

  // Volume in 3rd grade is ambiguous — the Explanation teaches cubic (geometric)
  // volume as a stretch/preview topic, but students also encounter liquid
  // volume (mL/L). The Explanation MUST disambiguate so students don't apply
  // length × width × height to a "how much water" problem.
  it('disambiguates cubic volume from liquid volume (mL/L)', () => {
    expect(explanationSrc).toMatch(/milliliters|mL/);
    expect(explanationSrc).toMatch(/liters|\bL\b/);
  });
});
