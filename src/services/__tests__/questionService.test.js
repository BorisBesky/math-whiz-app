const mockGetDocs = jest.fn();
const mockGetDoc = jest.fn();
const mockOnSnapshot = jest.fn();
const mockQuery = jest.fn((reference, ...constraints) => ({ reference, constraints }));
const mockWhere = jest.fn((field, operator, value) => ({ field, operator, value }));
const mockOrderBy = jest.fn((field, direction) => ({ orderBy: field, direction }));
const mockLimit = jest.fn((count) => ({ limit: count }));
const mockCollection = jest.fn((...segments) => ({ segments }));
const mockDoc = jest.fn((...segments) => ({ segments }));
const mockGetUserAttemptsCollectionRef = jest.fn();
const mockGetUserDocRef = jest.fn();
const mockGetCachedClassQuestions = jest.fn();
const mockSetCachedClassQuestions = jest.fn();
const mockIsSubtopicAllowed = jest.fn();

jest.mock('firebase/firestore', () => ({
  collection: (...args) => mockCollection(...args),
  query: (...args) => mockQuery(...args),
  where: (...args) => mockWhere(...args),
  orderBy: (...args) => mockOrderBy(...args),
  limit: (...args) => mockLimit(...args),
  getDocs: (...args) => mockGetDocs(...args),
  getDoc: (...args) => mockGetDoc(...args),
  doc: (...args) => mockDoc(...args),
  onSnapshot: (...args) => mockOnSnapshot(...args),
}));

jest.mock('../../firebase', () => ({ db: { name: 'test-db' } }));

jest.mock('../../utils/firebaseHelpers', () => ({
  getUserAttemptsCollectionRef: (...args) => mockGetUserAttemptsCollectionRef(...args),
  getUserDocRef: (...args) => mockGetUserDocRef(...args),
}));

jest.mock('../../utils/questionCache', () => ({
  getCachedClassQuestions: (...args) => mockGetCachedClassQuestions(...args),
  setCachedClassQuestions: (...args) => mockSetCachedClassQuestions(...args),
}));

jest.mock('../../utils/subtopicUtils', () => ({
  isSubtopicAllowed: (...args) => mockIsSubtopicAllowed(...args),
}));

jest.mock('../../content/registry', () => ({
  gradeWordPattern: () => '(?:grade\\s*)?[345](?:st|nd|rd|th)?',
  normalizeGradeKey: (value) => value,
}));

const {
  fetchQuestionsFromFirestore,
  getQuestionHistory,
  retryWithBackoff,
  subscribeToQuestionHistory,
} = require('../questionService');

const makeSnapshot = (documents) => ({
  docs: documents,
  empty: documents.length === 0,
  size: documents.length,
  forEach: (callback) => documents.forEach(callback),
});

const makeDocument = (id, data) => ({
  id,
  data: () => data,
});

describe('questionService quiz-loading performance', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockQuery.mockImplementation((reference, ...constraints) => ({ reference, constraints }));
    mockWhere.mockImplementation((field, operator, value) => ({ field, operator, value }));
    mockOrderBy.mockImplementation((field, direction) => ({ orderBy: field, direction }));
    mockLimit.mockImplementation((count) => ({ limit: count }));
    mockCollection.mockImplementation((...segments) => ({ segments }));
    mockDoc.mockImplementation((...segments) => ({ segments }));
    mockOnSnapshot.mockReset();
    mockGetUserAttemptsCollectionRef.mockReturnValue({ path: 'attempts' });
    mockGetUserDocRef.mockReturnValue({ path: 'profile' });
    mockGetCachedClassQuestions.mockReturnValue(null);
    mockIsSubtopicAllowed.mockReturnValue(true);
  });

  test('loads only the selected topic history when a topic is provided', async () => {
    mockGetDocs.mockResolvedValueOnce(makeSnapshot([
      makeDocument('attempt-2', { topic: 'Base Ten', timestamp: '2026-07-02T00:00:00Z' }),
      makeDocument('attempt-1', { topic: 'Base Ten', timestamp: '2026-07-01T00:00:00Z' }),
    ]));

    const history = await getQuestionHistory('student-1', 'Base Ten');

    expect(mockWhere).toHaveBeenCalledWith('topic', '==', 'Base Ten');
    expect(mockOrderBy).toHaveBeenCalledWith('timestamp', 'desc');
    expect(mockLimit).toHaveBeenCalledWith(300);
    expect(mockQuery).toHaveBeenCalledWith(
      { path: 'attempts' },
      { field: 'topic', operator: '==', value: 'Base Ten' },
      { orderBy: 'timestamp', direction: 'desc' },
      { limit: 300 }
    );
    expect(history.map((attempt) => attempt.id)).toEqual(['attempt-1', 'attempt-2']);
    expect(mockGetDoc).not.toHaveBeenCalled();
  });

  test('bounds the unfiltered history read used by the dashboard fallback', async () => {
    mockGetDocs.mockResolvedValueOnce(makeSnapshot([
      makeDocument('attempt-1', { topic: 'Base Ten', timestamp: '2026-07-01T00:00:00Z' }),
    ]));

    await getQuestionHistory('student-1');

    expect(mockWhere).not.toHaveBeenCalled();
    expect(mockQuery).toHaveBeenCalledWith(
      { path: 'attempts' },
      { orderBy: 'timestamp', direction: 'desc' },
      { limit: 300 }
    );
  });

  test('subscribes to local and server attempt updates, including pending-write metadata', () => {
    const unsubscribe = jest.fn();
    mockOnSnapshot.mockImplementation((attemptsQuery, options, onNext) => {
      onNext({
        docs: [
          makeDocument('attempt-2', { timestamp: '2026-07-02T00:00:00Z' }),
          makeDocument('attempt-1', { timestamp: '2026-07-01T00:00:00Z' }),
        ],
        metadata: { fromCache: true, hasPendingWrites: true },
      });
      return unsubscribe;
    });
    const onHistory = jest.fn();
    const onError = jest.fn();

    const stop = subscribeToQuestionHistory('student-1', onHistory, onError);

    expect(mockQuery).toHaveBeenCalledWith(
      { path: 'attempts' },
      { orderBy: 'timestamp', direction: 'desc' },
      { limit: 300 }
    );
    expect(mockOnSnapshot).toHaveBeenCalledWith(
      expect.any(Object),
      { includeMetadataChanges: true },
      expect.any(Function),
      onError
    );
    expect(onHistory).toHaveBeenCalledWith(
      [
        expect.objectContaining({ id: 'attempt-1' }),
        expect.objectContaining({ id: 'attempt-2' }),
      ],
      { fromCache: true, hasPendingWrites: true }
    );
    expect(stop).toBe(unsubscribe);
  });

  test('uses the already-loaded legacy history without another profile read', async () => {
    mockGetDocs.mockResolvedValueOnce(makeSnapshot([]));

    const history = await getQuestionHistory('student-1', 'Base Ten', [
      { id: 'base-ten-attempt', topic: 'Base Ten' },
      { id: 'fractions-attempt', topic: 'Fractions 4th' },
    ]);

    expect(history).toEqual([{ id: 'base-ten-attempt', topic: 'Base Ten' }]);
    expect(mockGetDoc).not.toHaveBeenCalled();
  });

  test('hydrates a repeated shared reference once and skips unused banks when the class pool is sufficient', async () => {
    const sharedReference = 'artifacts/test-app/sharedQuestionBank/shared-1';
    mockGetDocs.mockResolvedValueOnce(makeSnapshot([
      makeDocument('class-question-1', {
        topic: 'Base Ten',
        grade: 'G4',
        question: 'Question 1',
        questionBankRef: sharedReference,
      }),
      makeDocument('class-question-2', {
        topic: 'Base Ten',
        grade: 'G4',
        question: 'Question 2',
        questionBankRef: sharedReference,
      }),
    ]));
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        subtopic: 'place value',
        operation: 'place-value',
        tags: ['place-value'],
      }),
    });

    const questions = await fetchQuestionsFromFirestore(
      'Base Ten',
      'G4',
      'student-1',
      'class-1',
      [],
      'test-app',
      null,
      1
    );

    expect(questions).toHaveLength(2);
    expect(mockGetDoc).toHaveBeenCalledTimes(1);
    expect(mockGetDocs).toHaveBeenCalledTimes(1);
    expect(mockSetCachedClassQuestions).toHaveBeenCalledWith(
      'class-1',
      'Base Ten',
      'G4',
      'test-app',
      expect.arrayContaining([
        expect.objectContaining({ subtopic: 'place value', tags: ['place-value'] }),
      ])
    );
  });

  test('retryWithBackoff short-circuits on offline errors instead of sleeping', async () => {
    // Regression: `retryableErrors` includes `'unavailable'`, which is exactly
    // the code Firestore returns when the client is offline. Waiting 1s + 2s +
    // 4s only to end up in the same offline fallback made a poor first-quiz
    // experience — this test guards that offline errors throw immediately.
    const originalOnLine = navigator.onLine;
    Object.defineProperty(navigator, 'onLine', {
      value: false,
      configurable: true,
    });

    try {
      const start = Date.now();
      const call = jest.fn().mockRejectedValue(Object.assign(new Error('offline'), { code: 'unavailable' }));
      await expect(retryWithBackoff(call, { maxRetries: 3, initialDelay: 100 })).rejects.toThrow('offline');
      const elapsedMs = Date.now() - start;
      // A single call, no sleeps.
      expect(call).toHaveBeenCalledTimes(1);
      // Even accounting for CI slowness, we should be well under a single retry delay.
      expect(elapsedMs).toBeLessThan(150);
    } finally {
      Object.defineProperty(navigator, 'onLine', {
        value: originalOnLine,
        configurable: true,
      });
    }
  });

  test('starts personal and shared question-bank reads in parallel', async () => {
    let resolveUserQuestions;
    let resolveSharedQuestions;
    const userQuestions = new Promise((resolve) => { resolveUserQuestions = resolve; });
    const sharedQuestions = new Promise((resolve) => { resolveSharedQuestions = resolve; });
    mockGetDocs
      .mockReturnValueOnce(userQuestions)
      .mockReturnValueOnce(sharedQuestions);

    const resultPromise = fetchQuestionsFromFirestore(
      'Multiplication',
      'G3',
      'student-1',
      null,
      [],
      'test-app'
    );

    expect(mockGetDocs).toHaveBeenCalledTimes(2);
    resolveUserQuestions(makeSnapshot([]));
    resolveSharedQuestions(makeSnapshot([]));
    const questions = await resultPromise;
    expect(questions).toHaveLength(0);
    expect(questions.errors).toEqual({});
  });

  test('starts per-class question reads in parallel for multi-class students', async () => {
    // Regression: a serial `for (const classId of classIds)` loop meant that a
    // student enrolled in N classes waited for each class's retry budget in
    // turn; combined with the 4s outer quiz-start timeout, two slow classes
    // regularly produced zero bank questions. Fire the per-class Firestore
    // reads together so one slow class never blocks the others.
    let resolveClassA;
    let resolveClassB;
    const classA = new Promise((resolve) => { resolveClassA = resolve; });
    const classB = new Promise((resolve) => { resolveClassB = resolve; });
    mockGetDocs
      .mockReturnValueOnce(classA)
      .mockReturnValueOnce(classB);

    const resultPromise = fetchQuestionsFromFirestore(
      'Multiplication',
      'G3',
      'student-1',
      ['class-a', 'class-b'],
      [],
      'test-app',
      null,
      1
    );

    // Both class reads must be in flight before either resolves.
    expect(mockGetDocs).toHaveBeenCalledTimes(2);
    resolveClassA(makeSnapshot([
      makeDocument('class-a-q1', { topic: 'Multiplication', grade: 'G3', question: 'A?', questionId: 'class-a-q1' }),
    ]));
    resolveClassB(makeSnapshot([
      makeDocument('class-b-q1', { topic: 'Multiplication', grade: 'G3', question: 'B?', questionId: 'class-b-q1' }),
    ]));
    const questions = await resultPromise;
    expect(questions).toHaveLength(2);
    expect(questions.map((q) => q.questionId).sort()).toEqual(['class-a-q1', 'class-b-q1']);
    // Per-class caches are still written separately (one per class).
    expect(mockSetCachedClassQuestions).toHaveBeenCalledTimes(2);
  });

  test('per-class errors stay keyed by class id when fetching in parallel', async () => {
    // One class failing (index error, offline, etc.) must not block questions
    // from the other class — the student still practices with whatever was
    // reachable, and the failure is surfaced on `questions.errors`.
    mockGetDocs
      .mockRejectedValueOnce(Object.assign(new Error('index needed'), { code: 'failed-precondition' }))
      .mockResolvedValueOnce(makeSnapshot([
        makeDocument('class-b-q1', { topic: 'Multiplication', grade: 'G3', question: 'B?', questionId: 'class-b-q1' }),
      ]));

    const questions = await fetchQuestionsFromFirestore(
      'Multiplication',
      'G3',
      'student-1',
      ['class-a', 'class-b'],
      [],
      'test-app',
      null,
      1
    );

    expect(questions).toHaveLength(1);
    expect(questions[0].questionId).toBe('class-b-q1');
    expect(questions.errors['classQuestions:class-a']).toBeDefined();
    expect(questions.errors['classQuestions:class-b']).toBeUndefined();
  }, 15000);
});
