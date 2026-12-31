import React from 'react';
import { PlaceValueChart, DecimalSlide, RoundingNumberLine, PartialProductsBox } from './visuals';

// Shown when a student taps "Explain" on a Base Ten 5th question.
// Follows the kid-friendly inline-style pattern of the other Explanations.
const BaseTen5thExplanation = () => {
  const styles = {
    container: {
      fontFamily: "'Comic Sans MS', cursive, sans-serif",
      lineHeight: 1.6,
      color: '#333',
      padding: '0',
      margin: '0',
    },
    h1: {
      color: '#4f46e5',
      textAlign: 'center',
      fontSize: '2.5em',
      marginBottom: '20px',
      textShadow: '2px 2px 4px rgba(0,0,0,0.1)',
    },
    h2: {
      color: '#4338ca',
      fontSize: '1.8em',
      marginTop: '30px',
      borderBottom: '3px solid #4338ca',
      paddingBottom: '10px',
    },
    example: {
      background: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)',
      padding: '20px',
      borderRadius: '15px',
      margin: '20px 0',
      borderLeft: '5px solid #4f46e5',
    },
    tip: {
      background: 'linear-gradient(135deg, #a8e6cf 0%, #88d8a3 100%)',
      padding: '15px',
      borderRadius: '10px',
      margin: '15px 0',
      borderLeft: '5px solid #00b894',
    },
    visual: {
      background: 'linear-gradient(135deg, #e8f4f8 0%, #d1ecf1 100%)',
      padding: '20px',
      borderRadius: '15px',
      margin: '20px 0',
      border: '3px solid #3498db',
      textAlign: 'center',
      fontSize: '1.2em',
    },
    figure: {
      background: '#ffffff',
      padding: '16px',
      borderRadius: '15px',
      margin: '20px 0',
      border: '3px solid #3498db',
      textAlign: 'center',
    },
    caption: {
      fontSize: '0.95em',
      color: '#475569',
      marginTop: '10px',
    },
    emoji: {
      fontSize: '1.5em',
      marginRight: '10px',
    },
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.h1}>🔢 Decimals & Big Numbers!</h1>

      <h2 style={styles.h2}>🏠 Decimal place value</h2>
      <p>
        Every digit lives in a <strong>place</strong>, and each place is worth{' '}
        <strong>10 times</strong> the place to its right (and 1/10 of the place to its left).
      </p>
      <div style={styles.figure}>
        <PlaceValueChart digits="347.916" />
        <div style={styles.caption}>
          Step <strong style={{ color: '#dc2626' }}>left</strong> and a place is worth{' '}
          <strong>10 times</strong> as much. Step <strong style={{ color: '#2563eb' }}>right</strong>{' '}
          and it's worth <strong>one tenth</strong> as much.
        </div>
      </div>
      <div style={styles.visual}>
        3 4 7 <strong>.</strong> 9 1 6
        <br />
        hundreds · tens · ones <strong>·</strong> tenths · hundredths · thousandths
      </div>
      <div style={styles.example}>
        <span style={styles.emoji}>🔍</span>
        In 347.916, the 9 means <strong>9 tenths</strong> and the 6 means{' '}
        <strong>6 thousandths</strong>. And 340 is <strong>100 times</strong> as large as 3.4!
      </div>

      <h2 style={styles.h2}>✍️ Three ways to write the same number</h2>
      <p>
        Every decimal can be written three ways, and they all mean exactly the same thing.
      </p>
      <div style={styles.visual}>
        <strong>Digits:</strong> 347.916
        <br />
        <strong>Number name:</strong> three hundred forty-seven <em>and</em> nine hundred sixteen
        thousandths
        <br />
        <strong>Expanded form:</strong> 3 × 100 + 4 × 10 + 7 × 1 + 9 × (1/10) + 1 × (1/100) + 6 ×
        (1/1000)
      </div>
      <div style={styles.tip}>
        <span style={styles.emoji}>💡</span>
        <strong>Two big tips:</strong> the word <strong>"and"</strong> is how you say the decimal
        point — so 5.4 is "five <em>and</em> four tenths", never "five and four". And the{' '}
        <strong>last place you reach</strong> names the whole decimal part: 0.916 is "nine hundred
        sixteen <strong>thousandths</strong>" because the 6 sits in the thousandths place.
      </div>
      <div style={styles.example}>
        <span style={styles.emoji}>🕳️</span>
        <strong>Watch the placeholder zeros!</strong> 0.407 is "four hundred <strong>seven</strong>{' '}
        thousandths" — the 0 holds the hundredths place open. Drop it and you'd get 0.47, a
        completely different number.
      </div>

      <h2 style={styles.h2}>🚀 Powers of ten</h2>
      <p>
        Multiplying or dividing by 10, 100, or 1000 just <strong>slides the decimal point</strong>{' '}
        — one place per zero.
      </p>
      <div style={styles.figure}>
        <DecimalSlide digits="487" startGap={1} endGap={3} caption="4.87 × 100 = 487" />
        <div style={styles.caption}>
          <strong>× 100</strong> has two zeros, so the point takes <strong>two hops right</strong>.
        </div>
      </div>
      <div style={styles.figure}>
        <DecimalSlide digits="0487" startGap={4} endGap={1} caption="487 ÷ 1000 = 0.487" />
        <div style={styles.caption}>
          Dividing sends the point the other way — <strong>three hops left</strong> for{' '}
          <strong>÷ 1000</strong> (write a 0 in front to hold the ones place).
        </div>
      </div>
      <div style={styles.visual}>
        4.87 × 100 = <strong>487</strong> (point slides right 2 places ➡️)
        <br />
        487 ÷ 1000 = <strong>0.487</strong> (point slides left 3 places ⬅️)
      </div>

      <h2 style={styles.h2}>⚖️ Comparing decimals</h2>
      <p>
        To compare two decimals, line up the decimal points and check place by place from the
        left. The first place where the digits differ is the one that decides which number is
        bigger.
      </p>
      <div style={styles.visual}>
        0.45 vs 0.405
        <br />
        Tenths: 4 = 4. Keep looking.
        <br />
        Hundredths: 5 vs 0 → <strong>0.45 &gt; 0.405</strong>
      </div>
      <div style={styles.example}>
        <span style={styles.emoji}>🧩</span>
        <strong>Three more comparisons:</strong>
        <br />
        • 2.7 vs 2.70 → <strong>equal</strong> (extra end-zeros don't change value).
        <br />
        • 0.6 vs 0.58 → tenths 6 &gt; 5, so <strong>0.6 &gt; 0.58</strong> (more digits doesn't
        mean bigger!).
        <br />
        • 1.309 vs 1.31 → tenths equal, hundredths 0 &lt; 1, so <strong>1.309 &lt; 1.31</strong>.
      </div>
      <div style={styles.tip}>
        <span style={styles.emoji}>💡</span>
        <strong>Zero-padding trick:</strong> stuck comparing 0.6 and 0.58? Pad the shorter one
        with a zero: 0.<strong>60</strong> vs 0.58. Now both have hundredths and the comparison
        is obvious.
      </div>

      <h2 style={styles.h2}>🎯 Rounding decimals</h2>
      <p>
        Rounding asks <strong>"which end is closer?"</strong> Find the place you're rounding to,
        then peek at the <strong>next digit to the right</strong>: 5 or more → round up,
        4 or less → keep the digit.
      </p>
      <div style={styles.figure}>
        <RoundingNumberLine low="3.27" high="3.28" value="3.276" position={0.6} />
        <div style={styles.caption}>
          3.276 sits past the halfway mark between 3.27 and 3.28, so it's nearer to <strong>3.28</strong>.
        </div>
      </div>
      <div style={styles.example}>
        <span style={styles.emoji}>🔢</span>
        <strong>Three rounding moves to the nearest hundredth:</strong>
        <br />
        • 3.276 → look at the 6 (≥5) → round up → <strong>3.28</strong>.
        <br />
        • 4.812 → look at the 2 (&lt;5) → keep → <strong>4.81</strong>.
        <br />
        • 0.195 → look at the 5 → round up → <strong>0.20</strong> (and that trailing 0 matters —
        it shows the answer is accurate to the hundredths place).
      </div>
      <div style={styles.tip}>
        <span style={styles.emoji}>🚦</span>
        <strong>Rounding cheat sheet:</strong> nearest whole → look at the tenths; nearest tenth
        → look at the hundredths; nearest hundredth → look at the thousandths. Only one
        digit matters — the one <em>right next door</em>.
      </div>

      <h2 style={styles.h2}>✖️ Multiplying big numbers</h2>
      <p>Break the problem into friendly pieces, then add the pieces.</p>
      <div style={styles.figure}>
        <PartialProductsBox topParts={[200, 30, 4]} sideParts={[50, 6]} />
        <div style={styles.caption}>
          Split <strong>234</strong> into 200 + 30 + 4 and <strong>56</strong> into 50 + 6. Every
          box is one easy multiplication — then add all six.
        </div>
      </div>
      <div style={styles.visual}>
        234 × 56 = 234 × 50 + 234 × 6
        <br />
        = 11700 + 1404 = <strong>13104</strong>
      </div>

      <h2 style={styles.h2}>➗ Dividing by two-digit numbers</h2>
      <p>
        Ask: "How many groups of the divisor fit?" Multiples of 10 are your friends.
      </p>
      <div style={styles.example}>
        <span style={styles.emoji}>🧗</span>
        1248 ÷ 24 → 24 × 50 = 1200, and 48 ÷ 24 = 2, so the answer is <strong>52</strong>.
      </div>

      <h2 style={styles.h2}>🪙 Decimal arithmetic</h2>
      <p>
        Adding or subtracting? <strong>Line up the decimal points.</strong> Multiplying? Multiply
        as whole numbers, then place the point. Dividing by a whole number? The point in the
        answer sits right above the point in the dividend.
      </p>
      <div style={styles.visual}>
        3.45 + 2.8 = <strong>6.25</strong> · 7.2 − 3.45 = <strong>3.75</strong>
        <br />
        0.25 × 4 = <strong>1</strong> · 4.5 ÷ 5 = <strong>0.9</strong>
      </div>
      <div style={styles.tip}>
        <span style={styles.emoji}>🌟</span>
        <strong>Remember:</strong> decimals are just place value continued past the point — the
        same rules you already know keep working!
      </div>
    </div>
  );
};

export default BaseTen5thExplanation;
