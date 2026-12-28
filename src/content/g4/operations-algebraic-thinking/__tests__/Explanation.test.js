import React from 'react';
import { render, screen } from '@testing-library/react';
import Explanation from '../Explanation';

describe('OperationsAlgebraicThinkingExplanation', () => {
  it('renders the top-level page title', () => {
    render(<Explanation />);
    expect(
      screen.getByRole('heading', { level: 1, name: /Operations & Algebraic Thinking/i })
    ).toBeInTheDocument();
  });

  it('does not contain the Unicode replacement character in any section heading', () => {
    // The replacement character U+FFFD shows up as a black diamond / question mark
    // and means an emoji or character could not be decoded. Two h2 headings used
    // to ship with broken bytes here — guard against the regression.
    render(<Explanation />);
    const headings = screen.getAllByRole('heading');
    for (const heading of headings) {
      expect(heading.textContent).not.toContain('�');
    }
  });

  it('renders the expected top-level section headings', () => {
    render(<Explanation />);
    expect(screen.getByRole('heading', { name: /Multiplicative Comparisons/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Order of Operations/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Multiplication Properties/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Prime and Composite Numbers/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Factors and Multiples/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Number Patterns/i })).toBeInTheDocument();
  });

  // The manifest declares `multiplication word problems` and `division word
  // problems` as subtopics, and questions.js emits questions with those
  // subtopic tags. Both must have dedicated instruction sections; without them
  // students who click "Explain" on a word-problem question get no coverage of
  // the specific reading/parsing skill being asked.
  it('has a dedicated section for multiplication word problems', () => {
    render(<Explanation />);
    expect(
      screen.getByRole('heading', { name: /Multiplication Word Problems/i })
    ).toBeInTheDocument();
  });

  it('has a dedicated section for division word problems', () => {
    render(<Explanation />);
    expect(
      screen.getByRole('heading', { name: /Division Word Problems/i })
    ).toBeInTheDocument();
  });

  // The manifest declares `long division` AND `long division with remainder`
  // as separate subtopics. The Explanation used to combine them under one
  // "Long Division" H2, so a student who tapped "Explain" on a remainder-
  // interpretation question got generic long-division steps but no coverage
  // of what to DO with the remainder (round up for buses, drop for full
  // boxes, or report it as the answer).
  it('has a dedicated section for long division WITH REMAINDER', () => {
    render(<Explanation />);
    expect(
      screen.getByRole('heading', { name: /Long Division with Remainder/i })
    ).toBeInTheDocument();
  });

  it('teaches how to interpret the remainder in context (buses / boxes / leftovers)', () => {
    render(<Explanation />);
    // Three distinct remainder-interpretation scenarios: round up, drop,
    // and "the remainder IS the answer". These are the exact three types
    // 4th-grade state tests ask about.
    expect(screen.getByText(/Round UP/i)).toBeInTheDocument();
    expect(screen.getByText(/Drop the remainder/i)).toBeInTheDocument();
    expect(screen.getByText(/remainder IS the answer/i)).toBeInTheDocument();
  });

  // The PEMDAS mnemonic used to list "E = Exponents (you'll learn these
  // soon!)" — a dangling forward reference to a middle-school topic. The
  // Explanation now uses an age-appropriate variant that skips exponents.
  it('does not include a dangling "you\'ll learn later" forward reference', () => {
    render(<Explanation />);
    expect(screen.queryByText(/you'll learn these soon/i)).not.toBeInTheDocument();
  });
});
