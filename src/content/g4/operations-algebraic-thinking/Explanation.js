import React, { useEffect, useRef } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

const OperationsAlgebraicThinkingExplanation = () => {
  const divisionRef1 = useRef(null);
  const divisionRef2 = useRef(null);

  useEffect(() => {
    const longDivisionWithRemainder = `
      \\begin{array}{c|c}
        & 7 \\text{ R } 1 \\\\
        \\hline
        5 & 36 \\\\
        & \\underline{35} \\\\
        & 1
      \\end{array}
    `;

    const longDivisionNoRemainder = `
      \\begin{array}{c|c}
        & 21 \\\\
        \\hline
        4 & 84 \\\\
        & \\underline{8}\\phantom{4} \\\\
        & 04 \\\\
        & \\underline{4} \\\\
        & 0
      \\end{array}
    `;

    if (divisionRef1.current && divisionRef2.current) {
      try {
        katex.render(longDivisionWithRemainder, divisionRef1.current, {
          throwOnError: false,
          displayMode: true
        });
        katex.render(longDivisionNoRemainder, divisionRef2.current, {
          throwOnError: false,
          displayMode: true
        });
      } catch (e) {
        console.error("KaTeX rendering failed", e);
      }
    }
  }, []);

  const styles = {
    container: {
      fontFamily: "'Comic Sans MS', cursive, sans-serif",
      lineHeight: 1.6,
      color: '#333',
      padding: '0',
      margin: '0',
    },
    h1: {
      color: '#4a90e2',
      textAlign: 'center',
      fontSize: '2.5em',
      marginBottom: '20px',
      textShadow: '2px 2px 4px rgba(0,0,0,0.1)',
    },
    h2: {
      color: '#e74c3c',
      fontSize: '1.8em',
      marginTop: '30px',
      borderBottom: '3px solid #e74c3c',
      paddingBottom: '10px',
    },
    example: {
      background: 'linear-gradient(135deg, #ffeaa7 0%, #fab1a0 100%)',
      padding: '20px',
      borderRadius: '15px',
      margin: '20px 0',
      borderLeft: '5px solid #e17055',
    },
    tip: {
      background: 'linear-gradient(135deg, #a8e6cf 0%, #88d8a3 100%)',
      padding: '15px',
      borderRadius: '10px',
      margin: '15px 0',
      borderLeft: '5px solid #00b894',
    },
    funFact: {
      background: 'linear-gradient(135deg, #dda0dd 0%, #98d8c8 100%)',
      padding: '15px',
      borderRadius: '10px',
      margin: '15px 0',
      borderLeft: '5px solid #6c5ce7',
    },
    emoji: {
      fontSize: '1.5em',
      marginRight: '10px',
    },
  };

  return (
    <div style={styles.container} className="operations-algebraic-container">
      <h1 style={styles.h1}>🧮 Operations & Algebraic Thinking (4.OA)</h1>
      
      <h2 style={styles.h2}>🔍 Multiplicative Comparisons</h2>
      <p>Learn to compare quantities using multiplication! When we say "3 times as many," we multiply to find the answer.</p>
      
      <div style={styles.example}>
        <strong>Example:</strong> Sarah has 4 stickers. Tom has 3 times as many stickers as Sarah. How many stickers does Tom have?
        <br/><strong>Solution:</strong> 4 × 3 = 12 stickers
      </div>
      
      <div style={styles.tip}>
        <span style={styles.emoji}>💡</span><strong>Tip:</strong> Look for phrases like "times as many," "times as much," or "times larger" - these mean multiplication!
      </div>

      <h2 style={styles.h2}>🔢 Order of Operations</h2>
      <p>When a math problem has more than one operation, we need rules to know what to do first. This sets the "Order of Operations"!</p>

      <div style={styles.example}>
        <strong>The Rules (for 4th grade — no exponents yet):</strong>
        <br/>1. <strong>P</strong>arentheses () — do what's inside <em>first</em>.
        <br/>2. <strong>M</strong>ultiplication &amp; <strong>D</strong>ivision — left to right, whichever comes first.
        <br/>3. <strong>A</strong>ddition &amp; <strong>S</strong>ubtraction — left to right, whichever comes first.
        <br/><br/>
        <strong>Example:</strong> 4 + 3 × 2 = ?
        <br/>Wrong way: 4 + 3 = 7, then 7 × 2 = 14 ❌
        <br/>Right way (Multiply first): 3 × 2 = 6, then 4 + 6 = 10 ✅
        <br/><br/>
        <strong>With parentheses:</strong> (4 + 3) × 2 = 7 × 2 = <strong>14</strong>.
        Parentheses change the order!
      </div>

      <div style={styles.tip}>
        <span style={styles.emoji}>🚦</span><strong>Remember:</strong> Multiplication and Division are like VIPs - they get to go before Addition and Subtraction (unless there are parentheses)!
      </div>

      <h2 style={styles.h2}>✖️ Multiplication Properties</h2>
      <p>Special rules that help us solve multiplication problems faster!</p>
      
      <div style={styles.example}>
        <strong>1. Commutative Property (Order Property):</strong> You can multiply numbers in any order and get the same answer.
        <br/>3 × 5 = 15
        <br/>5 × 3 = 15
        <br/><br/>
        <strong>2. Associative Property (Grouping Property):</strong> You can change the grouping of numbers and get the same answer.
        <br/>(2 × 3) × 4 = 6 × 4 = 24
        <br/>2 × (3 × 4) = 2 × 12 = 24
        <br/><br/>
        <strong>3. Distributive Property:</strong> Breaking a number apart makes it easier to multiply.
        <br/>4 × 12 = 4 × (10 + 2)
        <br/>= (4 × 10) + (4 × 2)
        <br/>= 40 + 8
        <br/>= 48
         <br/><br/>
        <strong>4. Identity Property:</strong> Any number multiplied by 1 stays the same.
        <br/>7 × 1 = 7
         <br/><br/>
        <strong>5. Zero Property:</strong> Any number multiplied by 0 is 0.
        <br/>8 × 0 = 0
      </div>
      
      <div style={styles.tip}>
        <span style={styles.emoji}>🪄</span><strong>Magic Trick:</strong> Use the Associative Property to look for easy numbers to multiply first, like 2 × 5 = 10!
      </div>

      <h2 style={styles.h2}>🔢 Prime and Composite Numbers</h2>
      <p>Numbers can be organized into special groups based on their factors!</p>
      
      <div style={styles.example}>
        <strong>Prime Numbers:</strong> Have exactly 2 factors (1 and themselves)
        <br/>Examples: 2, 3, 5, 7, 11, 13, 17, 19...
        <br/><br/>
        <strong>Composite Numbers:</strong> Have more than 2 factors
        <br/>Examples: 4, 6, 8, 9, 10, 12, 14, 15...
      </div>
      
      <div style={styles.funFact}>
        <span style={styles.emoji}>🎯</span><strong>Fun Fact:</strong> The number 1 is neither prime nor composite - it's special!
      </div>

      <h2 style={styles.h2}>⚡ Factors and Multiples</h2>
      <p>Factors divide evenly into a number, while multiples are what you get when you multiply!</p>
      
      <div style={styles.example}>
        <strong>Factors of 12:</strong> 1, 2, 3, 4, 6, 12 (these all divide into 12 evenly)
        <br/><strong>Multiples of 5:</strong> 5, 10, 15, 20, 25, 30... (keep adding 5!)
      </div>
      
      <div style={styles.tip}>
        <span style={styles.emoji}>🎮</span><strong>Memory Trick:</strong> Factors are smaller (they fit inside), multiples are bigger (they multiply up)!
      </div>

      <h2 style={styles.h2}>🔄 Number Patterns</h2>
      <p>Discover the rules that make number sequences work!</p>
      
      <div style={styles.example}>
        <strong>Pattern:</strong> 3, 6, 9, 12, 15, ?
        <br/><strong>Rule:</strong> Add 3 each time
        <br/><strong>Next number:</strong> 18
      </div>
      
      <div style={styles.tip}>
        <span style={styles.emoji}>🕵️</span><strong>Pattern Detective:</strong> Look at the difference between numbers to find the rule!
      </div>

      <h2 style={styles.h2}>✖️ Two-Digit × One-Digit Multiplication</h2>
      <p>Learn to multiply bigger numbers step by step!</p>
      
      <div style={styles.example}>
        <strong>Example: 64 × 8</strong>
        <br/>
        <div style={{fontFamily: 'monospace', fontSize: '1.2em', margin: '10px 0'}}>
          {'    64'}
          <br/>{'  ×  8'}
          <br/>{'_____'}
        </div>
        <strong>Step 1:</strong> Multiply the ones: 4 × 8 = 32
        <br/>Write down 2, carry the 3
        <br/><br/>
        <strong>Step 2:</strong> Multiply the tens: 6 × 8 = 48
        <br/>Add the carried 3: 48 + 3 = 51
        <br/><br/>
        <div style={{fontFamily: 'monospace', fontSize: '1.2em', margin: '10px 0'}}>
          {'    64'}
          <br/>{'  ×  8'}
          <br/>{'_____'}
          <br/>{'   512'}
        </div>
        <strong>Answer: 64 × 8 = 512</strong>
      </div>

      <div style={styles.tip}>
        <span style={styles.emoji}>📝</span><strong>Multiplication Tip:</strong> Always start with the ones place and remember to carry over!
      </div>

      <h2 style={styles.h2}>📖 Multiplication Word Problems</h2>
      <p>Word problems tell a story — your job is to figure out which numbers to multiply. Look for equal groups!</p>

      <div style={styles.example}>
        <strong>Example:</strong> A library has 24 shelves with 6 books on each shelf. How many books are there in total?
        <br/><br/>
        <strong>Step 1 — Find the groups:</strong> 24 shelves (that's the number of groups).
        <br/><strong>Step 2 — Find how many in each group:</strong> 6 books per shelf.
        <br/><strong>Step 3 — Multiply:</strong> 24 × 6 = 144 books.
        <br/><br/>
        <strong>Answer: 144 books</strong>
      </div>

      <div style={styles.tip}>
        <span style={styles.emoji}>🔑</span><strong>Key words that mean multiply:</strong> "in each," "per," "every," "rows of," "groups of," "times as many," "altogether" (when equal groups are involved).
      </div>

      <div style={styles.tip}>
        <span style={styles.emoji}>🧠</span><strong>4-Step Plan:</strong>
        <br/>1. <strong>Read</strong> the whole problem — twice if you need to.
        <br/>2. <strong>Ask:</strong> "Are there equal groups?" If yes, it's probably multiplication.
        <br/>3. <strong>Write</strong> the number sentence: groups × amount in each group.
        <br/>4. <strong>Check:</strong> Does your answer make sense in the story?
      </div>

      <h2 style={styles.h2}>➗ Long Division</h2>
      <p>Break a big division problem into smaller steps that divide evenly.</p>

      <div style={styles.example}>
        <strong>Example: 84 ÷ 4 (no remainder)</strong>
        <br/>
        <div ref={divisionRef2} style={{textAlign: 'center', margin: '20px 0'}} />
        <strong>Step 1:</strong> How many 4s fit into 8? 4 × <strong>2</strong> = 8. Write a 2 above the 8.
        <br/><strong>Step 2:</strong> Subtract: 8 − 8 = 0. Bring down the next digit (4).
        <br/><strong>Step 3:</strong> How many 4s fit into 4? 4 × <strong>1</strong> = 4. Write a 1.
        <br/><strong>Step 4:</strong> Subtract: 4 − 4 = 0. Nothing left over.
        <br/><br/>
        <strong>Answer: 84 ÷ 4 = 21</strong>
      </div>

      <div style={styles.tip}>
        <span style={styles.emoji}>✅</span><strong>Check:</strong> multiply your answer back: 21 × 4 = 84. ✓
      </div>

      <h2 style={styles.h2}>🧩 Long Division with Remainder</h2>
      <p>Sometimes the numbers don't share evenly — whatever is left over is the <strong>remainder</strong>.</p>

      <div style={styles.example}>
        <strong>Example: 36 ÷ 5</strong>
        <br/>
        <div ref={divisionRef1} style={{textAlign: 'center', margin: '20px 0'}} />
        <strong>Step 1:</strong> How many 5s fit into 36? 5 × <strong>7</strong> = 35 (the closest without going over).
        <br/><strong>Step 2:</strong> Subtract: 36 − 35 = <strong>1</strong>.
        <br/><strong>Step 3:</strong> 1 is less than 5, so we stop — 1 is the remainder.
        <br/><br/>
        <strong>Answer: 36 ÷ 5 = 7 remainder 1</strong>
      </div>

      <div style={styles.example}>
        <strong>🚌 Interpreting the remainder — three common story types:</strong>
        <br/><br/>
        <strong>Round UP</strong> — "How many buses to carry 36 kids if each bus seats 5?"
        <br/>36 ÷ 5 = 7 R 1. You still need a bus for the extra kid, so the answer is <strong>8 buses</strong>.
        <br/><br/>
        <strong>Drop the remainder</strong> — "A box holds 5 cookies. How many full boxes from 36 cookies?"
        <br/>36 ÷ 5 = 7 R 1. The leftover cookie isn't a full box, so the answer is <strong>7 full boxes</strong>.
        <br/><br/>
        <strong>The remainder IS the answer</strong> — "36 cookies shared among 5 kids. How many are left over?"
        <br/>36 ÷ 5 = 7 R 1. The answer is <strong>1 cookie</strong>.
      </div>

      <div style={styles.tip}>
        <span style={styles.emoji}>🤔</span><strong>Ask yourself:</strong> Does the story want (a) how many groups, (b) how many in each group, or (c) the leftovers? That tells you what to do with the remainder.
      </div>

      <h2 style={styles.h2}>📖 Division Word Problems</h2>
      <p>Division word problems ask you to <em>share equally</em> or <em>make equal groups</em>. Sometimes there's a leftover — that's the <strong>remainder</strong>.</p>

      <div style={styles.example}>
        <strong>Example:</strong> 29 students are divided equally into 4 groups. How many students are in each group, and how many students are left over?
        <br/><br/>
        <strong>Step 1 — Find the total:</strong> 29 students.
        <br/><strong>Step 2 — Find the number of groups:</strong> 4 groups.
        <br/><strong>Step 3 — Divide:</strong> 29 ÷ 4 = 7 remainder 1.
        <br/><br/>
        <strong>Answer: 7 students in each group with 1 student left over.</strong>
      </div>

      <div style={styles.tip}>
        <span style={styles.emoji}>🔑</span><strong>Key words that mean divide:</strong> "shared equally," "split into," "divided into," "each group gets," "how many in each," "left over."
      </div>

      <div style={styles.tip}>
        <span style={styles.emoji}>🤔</span><strong>What does the remainder mean?</strong> The remainder is what's left when things don't share evenly. Always ask: "Does the story want the number in each group, the number of groups, or the leftovers?"
      </div>

      <div style={styles.funFact}>
        <span style={styles.emoji}>🌟</span><strong>You're Amazing!</strong> 4th grade math helps you think like a mathematician. Keep exploring patterns and relationships in numbers!
      </div>
    </div>
  );
};

export default OperationsAlgebraicThinkingExplanation;
