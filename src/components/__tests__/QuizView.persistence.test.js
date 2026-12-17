import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import QuizView from '../QuizView';

const makeProps = (overrides = {}) => ({
  currentQuiz: [{
    question: 'What is 2 + 2?',
    questionType: 'multiple-choice',
    options: ['3', '4'],
    correctAnswer: '4',
  }],
  currentQuestionIndex: 0,
  currentTopic: 'Addition',
  userAnswer: '4',
  numericInput: '',
  feedback: { type: 'success', message: 'Correct!' },
  isAnswered: true,
  answerSaveStatus: 'saved',
  showHint: false,
  drawingImageBase64: null,
  isValidatingDrawing: false,
  drawingFeedback: null,
  writeInAnswer: '',
  fillInAnswers: [],
  fillInResults: [],
  quizContainerRef: { current: null },
  pauseQuiz: jest.fn(),
  navigateApp: jest.fn(),
  handleAnswer: jest.fn(),
  checkAnswer: jest.fn(),
  nextQuestion: jest.fn(),
  retryQuestionAttempt: jest.fn(),
  handleExplainConcept: jest.fn(),
  handleNumericChange: jest.fn(),
  handleDrawingChange: jest.fn(),
  handleWriteInChange: jest.fn(),
  setFillInAnswers: jest.fn(),
  setShowHint: jest.fn(),
  setUserAnswer: jest.fn(),
  formatMathText: (value) => value,
  ...overrides,
});

describe('QuizView answer persistence controls', () => {
  test('blocks the next question while the answer write is pending', () => {
    const props = makeProps({ answerSaveStatus: 'saving' });
    render(<QuizView {...props} />);

    const savingButton = screen.getByRole('button', { name: /saving answer/i });
    expect(savingButton).toBeDisabled();
    fireEvent.click(savingButton);
    expect(props.nextQuestion).not.toHaveBeenCalled();
  });

  test('offers a retry instead of advancing when the write fails', () => {
    const props = makeProps({ answerSaveStatus: 'error' });
    render(<QuizView {...props} />);

    fireEvent.click(screen.getByRole('button', { name: /retry save/i }));
    expect(props.retryQuestionAttempt).toHaveBeenCalledTimes(1);
    expect(props.nextQuestion).not.toHaveBeenCalled();
  });

  test('allows the next question after the write is acknowledged', () => {
    const props = makeProps();
    render(<QuizView {...props} />);

    fireEvent.click(screen.getByRole('button', { name: /next question/i }));
    expect(props.nextQuestion).toHaveBeenCalledTimes(1);
  });
});

describe('QuizView multiple-choice rendering with underscore placeholders', () => {
  // Regression guard: fact-family MCs, fraction comparison MCs, decimal
  // comparison MCs and the g4-OA number pattern MC all ship a literal "__" or
  // "___" inside their prompt text. The old `isFillInTheBlanksQuestion` detected
  // those underscores by regex and routed the whole question into the fill-in
  // UI, dropping the MC options the student was supposed to pick from.
  const makeMcProps = (question) => ({
    currentQuiz: [question],
    currentQuestionIndex: 0,
    currentTopic: 'Division',
    userAnswer: null,
    numericInput: '',
    feedback: null,
    isAnswered: false,
    answerSaveStatus: 'idle',
    showHint: false,
    drawingImageBase64: null,
    isValidatingDrawing: false,
    drawingFeedback: null,
    writeInAnswer: '',
    fillInAnswers: [],
    fillInResults: [],
    quizContainerRef: { current: null },
    pauseQuiz: jest.fn(),
    navigateApp: jest.fn(),
    handleAnswer: jest.fn(),
    checkAnswer: jest.fn(),
    nextQuestion: jest.fn(),
    retryQuestionAttempt: jest.fn(),
    handleExplainConcept: jest.fn(),
    handleNumericChange: jest.fn(),
    handleDrawingChange: jest.fn(),
    handleWriteInChange: jest.fn(),
    setFillInAnswers: jest.fn(),
    setShowHint: jest.fn(),
    setUserAnswer: jest.fn(),
    formatMathText: (value) => value,
  });

  test('fact-family MC with `__` renders every option as a button', () => {
    const props = makeMcProps({
      question: '4 × __ = 20. What number goes in the blank?',
      questionType: 'multiple-choice',
      options: ['4', '5', '6', '7'],
      correctAnswer: '5',
    });
    render(<QuizView {...props} />);

    // Each option is a clickable button
    ['4', '5', '6', '7'].forEach((option) => {
      expect(screen.getByRole('button', { name: new RegExp(`^[A-D]\\. ${option}$`) })).toBeInTheDocument();
    });
    // The fill-in UI's text input must NOT be rendered
    expect(screen.queryByPlaceholderText('?')).not.toBeInTheDocument();
    // And the "Select an answer" prompt confirms the MC code-path
    expect(screen.getByText(/select an answer/i)).toBeInTheDocument();
  });

  test('fraction comparison MC with `___` renders ≤ ≥ = buttons', () => {
    const props = makeMcProps({
      question: 'Compare these fractions: 3/4 ___ 5/6',
      questionType: 'multiple-choice',
      options: ['<', '>', '='],
      correctAnswer: '<',
    });
    render(<QuizView {...props} />);

    ['<', '>', '='].forEach((option) => {
      expect(screen.getByRole('button', { name: new RegExp(`^[A-C]\\. ${option === '<' ? '&lt;|<' : option}$`) })).toBeInTheDocument();
    });
    expect(screen.queryByPlaceholderText('?')).not.toBeInTheDocument();
  });

  test('clicking an MC option calls handleAnswer, not setFillInAnswers', () => {
    const props = makeMcProps({
      question: '4 × __ = 20. What number goes in the blank?',
      questionType: 'multiple-choice',
      options: ['4', '5', '6', '7'],
      correctAnswer: '5',
    });
    render(<QuizView {...props} />);

    fireEvent.click(screen.getByRole('button', { name: /^B\. 5$/ }));
    expect(props.handleAnswer).toHaveBeenCalledWith('5');
    expect(props.setFillInAnswers).not.toHaveBeenCalled();
  });

  test('fill-in question with explicit type still renders as fill-in', () => {
    const props = makeMcProps({
      question: 'What number comes next in the pattern? 2, 4, 6, __',
      questionType: 'fill-in-the-blanks',
      correctAnswer: '8',
    });
    render(<QuizView {...props} />);

    // The fill-in text input IS rendered for explicit fill-in types
    expect(screen.getByPlaceholderText('?')).toBeInTheDocument();
    // And no MC buttons for options are shown
    expect(screen.queryByRole('button', { name: /^[A-D]\. /i })).not.toBeInTheDocument();
  });
});
