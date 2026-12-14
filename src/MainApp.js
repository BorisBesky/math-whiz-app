/* global __app_id, __initial_auth_token */
import React, { useState, useEffect, useRef, useCallback } from "react";
import { Navigate, Routes, Route, useLocation, useNavigate, useParams } from "react-router-dom";
// KaTeX is loaded dynamically when quiz starts (see useEffect below)
import {
  Award,
  Coins,
  Play,
} from "lucide-react";
import {
  signInAnonymously,
  onAuthStateChanged,
  signInWithCustomToken,
} from "firebase/auth";
import {
  doc,
  setDoc,
  onSnapshot,
  updateDoc,
  increment,
  arrayUnion,
  getDoc,
  collection,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import { auth, db } from './firebase';
import { useAuth } from './contexts/AuthContext';
import { TutorialProvider, useTutorial } from './contexts/TutorialContext';
import TutorialOverlay from './components/TutorialOverlay';
import { mainAppTutorial } from './tutorials/mainAppTutorial';
import { dashboardTutorial } from './tutorials/dashboardTutorial';
import { storeTutorial } from './tutorials/storeTutorial';
import SketchOverlay from './components/SketchCanvas';
import AdBanner from './components/AdBanner';
import { isNumericQuestion, normalizeNumericAnswer, isAIEvaluatedQuestion, isFillInTheBlanksQuestion, parseBlanks, parseCorrectAnswers, validateBlankAnswerCount, validateFillInAnswers } from './utils/answer-helpers';
import {
  adaptAnsweredHistory,
  nextTargetComplexity,
  computePerTopicComplexity,
  rankQuestionsByComplexity,
} from "./utils/complexityEngine";
import { APP_STATES } from "./constants/topics";
import {
  DEFAULT_DAILY_GOAL,
  DAILY_GOAL_BONUS,
  STORE_BACKGROUND_COST,
  DEFAULT_BACKGROUND_IMAGE,
  conceptExplanationFiles,
} from "./constants/appConstants";
import {
  getAllGrades,
  getDefaultGradeKey,
  getGrade,
  getTopicContent,
  getTopicNamesForGrade,
  normalizeGradeKey,
  prepareQuestionsForDisplay,
} from "./content/registry";
import {
  getTodayDateString,
	  getUserDocRef,
	  getUserAttemptsCollectionRef,
	  sanitizeTopicName,
  sanitizeObject,
  encodeTopicForPath,
  decodeTopicFromPath,
} from "./utils/firebaseHelpers";
import { loadStoreImages, getCachedStoreImages } from "./utils/storeImages";
import { isVideoStoreMedia } from "./utils/storeMedia";
import { resetTransientQuizState } from './utils/quizStateHelpers';
import AppHeader from './components/AppHeader';
import StoreMedia from "./components/StoreMedia";
import TopicSelection from './components/TopicSelection';
import StudentProfile from './components/StudentProfile';
import GuestUpgradeModal from './components/guest/GuestUpgradeModal';
import GuestSaveBanner from './components/guest/GuestSaveBanner';
import Dashboard from './components/Dashboard';
import {
  CHARACTER_PRICE,
  DEFAULT_CHARACTER_ID,
  getConflictingCategories,
  isAccessoryOwned,
  isCharacterAvailable,
  resolveSelectedCharacterId,
} from './components/rewards/rewardConfig';
import { getQuestionHistory } from "./services/questionService";
import { generateQuizQuestions } from "./services/quizGenerationService";
import { getQuestionMasteryKey } from "./utils/questionKey";
import { getTopicAvailability } from "./services/topicAvailability";
import {
  normalizeAllowedSubtopics,
  normalizeAllowedSubtopicsByTopic,
} from "./utils/subtopicUtils";
import { getPortalMessagesPath } from "./utils/userRoles";
import { purchasePlanetItem, setPlanetItemActive } from './services/planetStoreService';
import { purchaseCharacterSkill } from './services/characterSkillStoreService';
import useFeatureSettings from "./hooks/useFeatureSettings";

// Keep the quote catalog and progress helpers out of the initial app bundle.
const saveSecretMessageCompletion = (...args) => import('./services/secretMessageProgressService')
  .then(module => module.saveSecretMessageCompletion(...args));

// Lazy-loaded components — only fetched when the user navigates to them
const QuizView = React.lazy(() => import('./components/QuizView'));
const SecretMessageQuiz = React.lazy(() => import('./components/secretMessage/SecretMessageQuiz'));
const QuizResults = React.lazy(() => import('./components/QuizResults'));
const RewardsStore = React.lazy(() =>
  import(/* webpackChunkName: "rewards-store-accessory-fits-v50" */ './components/RewardsStore')
);
const ContentModal = React.lazy(() => import('./components/ContentModal'));
const StudentInbox = React.lazy(() => import('./components/messaging/StudentInbox'));

// Re-export db for backward compatibility
export { db } from './firebase';

// Store items are now loaded dynamically from Firebase Storage

// Registry-backed: matches grade keys and ordinal digits for however many
// grades exist ('G5' works the day a g5 content folder is enabled).
const normalizeClassGrade = (gradeValue) => normalizeGradeKey(gradeValue);

// The app predates grade selection: the top-level `dailyGoals`/`progress`
// fields and the dual-write branches in checkAnswer are pinned to that
// historical G3-era data model. This is intentionally NOT the registry's
// default grade — it names the legacy data shape, which never changes even
// if the default grade someday does.
const LEGACY_GRADE_KEY = "G3";

// Topic names for a grade with the historical fallback to the default grade.
const topicNamesForGrade = (gradeKey) => {
  const names = getTopicNamesForGrade(gradeKey);
  return names.length > 0 ? names : getTopicNamesForGrade(getDefaultGradeKey());
};

const gradeShortLabel = (gradeKey) =>
  getGrade(gradeKey)?.shortLabel || getGrade(getDefaultGradeKey())?.shortLabel || "";

const normalizeQuestionBankProbability = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number'
    ? value
    : Number.parseFloat(String(value).replace('%', '').trim());
  if (!Number.isFinite(parsed)) return null;
  const asRatio = parsed > 1 ? parsed / 100 : parsed;
  return Math.max(0, Math.min(1, asRatio));
};

const ResumeModal = ({ userData, startNewQuiz, resumePausedQuiz, navigateApp }) => {
  const { topic: topicParam } = useParams();
  const t = decodeTopicFromPath(topicParam);
  const pausedQuizData = userData?.pausedQuizzes?.[t];
  const hasPausedQuestions = (pausedQuizData?.questions || []).length > 0;
  const [isStarting, setIsStarting] = useState(false);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50">
      <div className="bg-white/50 backdrop-blur-sm rounded-2xl shadow-xl max-w-sm w-full p-8 text-center">
        <h3 className="text-2xl font-bold text-gray-800 mb-4">
          Paused Quiz Found!
        </h3>
        <p className="text-gray-600 mb-8">
          Do you want to continue your quiz on "{t}" or start a new one?
        </p>
        <div className="flex flex-col gap-4">
          <button
            disabled={isStarting}
            onClick={async () => {
              if (isStarting) return;
              setIsStarting(true);
              if (process.env.NODE_ENV !== 'production') {
                console.log('[Resume] Resume paused button clicked', { topic: t, hasPausedQuestions });
              }
              try {
                if (hasPausedQuestions) {
                  resumePausedQuiz(t);
                } else {
                  await startNewQuiz(t);
                }
                navigateApp(`/quiz/${encodeTopicForPath(t)}`, {
                  state: { fromResumeModal: true },
                });
              } catch (error) {
                console.error('[Resume] Error resuming quiz:', error);
                setIsStarting(false);
              }
            }}
            className={`w-full bg-blue-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2 ${isStarting ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Play size={20} /> {isStarting ? 'Resuming...' : 'Resume Paused Quiz'}
          </button>
          <button
            disabled={isStarting}
            onClick={async () => {
              if (isStarting) return;
              setIsStarting(true);
              if (process.env.NODE_ENV !== 'production') {
                console.log('[Resume] Start new button clicked', { topic: t });
              }
              try {
                await startNewQuiz(t);
                navigateApp(`/quiz/${encodeTopicForPath(t)}`, {
                  state: { fromResumeModal: true },
                });
              } catch (error) {
                console.error('[Resume] Error starting new quiz:', error);
                setIsStarting(false);
              }
            }}
            className={`w-full bg-gray-200 text-gray-800 font-bold py-3 px-6 rounded-lg hover:bg-gray-300 transition ${isStarting ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isStarting ? 'Starting...' : 'Start New Quiz'}
          </button>
        </div>
      </div>
    </div>
  );
};

const MainAppContent = () => {
  const { startTutorial } = useTutorial();
  const { user: authUser, logout: authLogout, userRole, googleRedirect, clearGoogleRedirect } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isPlanetStore = /(?:^|\/)store\/?$/.test(location.pathname)
    && new URLSearchParams(location.search).get('tab') === 'planet';

  // Determine base app path once per mount; remains constant ("/app" or "").
  const appBasePathRef = useRef(location.pathname.startsWith('/app') ? '/app' : '');

  const navigateApp = useCallback(
    (to, options) => {
      const normalized = to.startsWith('/') ? to : `/${to}`;
      navigate(`${appBasePathRef.current}${normalized}`, options);
    },
    [navigate]
  );
  const [user, setUser] = useState(null);
  // Admin-controlled runtime switch (artifacts/{appId}/settings/features).
  // Falls back to disabled while loading, when missing, or on read errors.
  const { settings: featureSettings } = useFeatureSettings({
    appId: typeof __app_id !== "undefined" ? __app_id : "default-app-id",
    enabled: Boolean(authUser),
  });
  const aiStoryEnabled = featureSettings.aiStoryEnabled === true;
  const [userData, setUserData] = useState(null);
  // Guest (anonymous) students get a "save your progress" flow. The profile
  // flag covers the moment right after linking, before the auth object updates.
  const isGuest = Boolean(authUser?.isAnonymous) && userData?.isAnonymous !== false;
  const [guestUpgrade, setGuestUpgrade] = useState({ open: false, existingAccount: null });
  const openGuestUpgrade = useCallback(() => setGuestUpgrade({ open: true, existingAccount: null }), []);
  const closeGuestUpgrade = useCallback(() => setGuestUpgrade({ open: false, existingAccount: null }), []);

  // Back from a Google redirect where the Google account already had its own
  // Math Whiz account: offer to sign in and move the guest's progress.
  useEffect(() => {
    if (googleRedirect?.status === 'exists' && googleRedirect.existingAccount) {
      setGuestUpgrade({ open: true, existingAccount: googleRedirect.existingAccount });
      clearGoogleRedirect();
    }
  }, [googleRedirect, clearGoogleRedirect]);
  const [selectedGrade, setSelectedGrade] = useState(getDefaultGradeKey());
  const [currentTopic, setCurrentTopic] = useState(null);
  const [currentQuiz, setCurrentQuiz] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [userAnswer, setUserAnswer] = useState(null);
  const [numericInput, setNumericInput] = useState(''); // For number pad input
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState(null); // Changed to null, will hold an object {message, type}
  const [isAnswered, setIsAnswered] = useState(false);
  const [answerSaveStatus, setAnswerSaveStatus] = useState('idle');
  const pendingQuestionAttemptRef = useRef(null);
  const answerSubmissionInFlightRef = useRef(false);
  const [quizState, setQuizState] = useState(APP_STATES.TOPIC_SELECTION); // App states managed via constants

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedContent, setGeneratedContent] = useState("");
  const [modalTitle, setModalTitle] = useState("");
  const [modalReactComponent, setModalReactComponent] = useState(null);
  const [purchaseFeedback, setPurchaseFeedback] = useState("");
  const [storyCreatedForCurrentQuiz, setStoryCreatedForCurrentQuiz] =
    useState(false);
  // Store UI: selected theme tab (animals | halloween | magic)
  const [storeTheme, setStoreTheme] = useState("animals");
  // Store items loaded dynamically from Firebase Storage
  const [storeItems, setStoreItems] = useState([]);
  // Image popup state
  const [popupImage, setPopupImage] = useState(null);
  const storeContainerRef = useRef(null);
  // Enrollment state derived solely from artifacts/{appId}/classStudents
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [enrolledClasses, setEnrolledClasses] = useState([]);
  const [selectedQuizClassIds, setSelectedQuizClassIds] = useState([]);
  // Prevent repeated quiz initialization loops when resuming/starting
  const quizInitInProgressRef = useRef(false);
  // Track whether the current quiz has been completed (to prevent re-pausing on navigation)
  const quizFinishedRef = useRef(false);
  // Guard to prevent snapshot-driven grade reverts immediately after a user-initiated grade change
  const gradeChangeInProgressRef = useRef(false);
  // Class selection may choose an initial grade, but should not override a
  // student's later choice of another enabled grade.
  const classGradeSelectionRef = useRef(null);

  // Navigate to login page for anonymous users to upgrade their account
  const handleUserClick = () => {
    navigateApp('/profile');
  };

  // Custom logout handler that navigates to login page
  const handleLogout = async () => {
    // Signing a guest out abandons their progress (an anonymous session can't
    // be signed back into), so point them at "Save progress" first.
    if (isGuest && !window.confirm(
      "You're playing as a guest. If you switch user now, your coins and progress will be lost.\n\nPress Cancel and use \"Save progress\" to keep them, or OK to switch anyway."
    )) {
      return;
    }
    try {
      await authLogout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleStoreImageClick = useCallback((item) => {
    setPopupImage(item);
  }, []);

  const handleClosePopupImage = useCallback(() => {
    setPopupImage(null);
  }, []);

  // Memoized callbacks for child components to prevent re-renders
  const handleDrawingChange = useCallback((imageData) => {
    setDrawingImageBase64(imageData);
  }, []);

  const handleWriteInChange = useCallback((text) => {
    setWriteInAnswer(text);
  }, []);

  const handleNumericChange = useCallback((value) => {
    setNumericInput(value);
    setUserAnswer(value);
  }, []);

  // New state variables for story problem functionality
  const [showStoryHint, setShowStoryHint] = useState(false);
  const [showStoryAnswer, setShowStoryAnswer] = useState(false);
  const [storyData, setStoryData] = useState(null);

  // Drawing question state
  const [drawingImageBase64, setDrawingImageBase64] = useState(null);
  const [isValidatingDrawing, setIsValidatingDrawing] = useState(false);
  const [drawingFeedback, setDrawingFeedback] = useState(null);
  
  // Write-in answer state
  const [writeInAnswer, setWriteInAnswer] = useState('');
  
  // Fill-in-the-blanks answer state
  const [fillInAnswers, setFillInAnswers] = useState([]);

  const chooseQuizClass = useCallback((classId, gradeLevel) => {
    const selectedClass = enrolledClasses.find((classItem) => classItem.id === classId);
    const classGrade = normalizeClassGrade(
      gradeLevel || selectedClass?.gradeLevel || selectedClass?.grade
    );

    setSelectedQuizClassIds([classId]);
    setUserData((prev) => (
      prev
        ? {
          ...prev,
          selectedQuizClassId: classId,
          ...(classGrade ? { selectedGrade: classGrade } : {}),
        }
        : prev
    ));

    if (user) {
      const userDocRef = getUserDocRef(user.uid);
      if (userDocRef) {
        updateDoc(userDocRef, {
          selectedQuizClassId: classId,
          ...(classGrade ? { selectedGrade: classGrade } : {}),
        }).catch((error) => {
          console.warn('Could not persist selected class:', error);
        });
      }
    }

    if (classGrade && classGrade !== selectedGrade) {
      gradeChangeInProgressRef.current = true;
      setSelectedGrade(classGrade);
      setTimeout(() => {
        gradeChangeInProgressRef.current = false;
      }, 1000);
    }
  }, [enrolledClasses, selectedGrade, user]);

  const commitQuestionAttempt = async ({ userDocRef, updates, attemptId, attemptRecord }) => {
    const batch = writeBatch(db);
    const attemptsRef = getUserAttemptsCollectionRef(user.uid);
    if (!attemptsRef) {
      throw new Error('Could not resolve attempt history collection.');
    }
    batch.set(doc(attemptsRef, attemptId), attemptRecord, { merge: true });
    batch.update(userDocRef, updates);
    await batch.commit();
  };

  const showAttemptSaveError = (error) => {
    console.error('Failed to save question attempt:', error);
    setFeedback({
      type: 'error',
      message: 'Your answer is not saved yet. Check your connection, then tap Retry Save.',
    });
  };

  const persistQuestionAttempt = async (userDocRef, updates, questionRecord) => {
    const attemptId = questionRecord.id || `${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const attemptRecord = {
      ...questionRecord,
      id: attemptId,
    };
    const date = attemptRecord.date || getTodayDateString();

    updates['questionSummary.total'] = increment(1);
    updates['questionSummary.latestActivity'] = attemptRecord.timestamp || new Date().toISOString();
    updates[`questionStatsByDate.${date}.total`] = increment(1);
    updates[`questionStatsByDate.${date}.latestActivity`] = attemptRecord.timestamp || new Date().toISOString();

    if (attemptRecord.isCorrect) {
      updates['questionSummary.correct'] = increment(1);
      updates[`questionStatsByDate.${date}.correct`] = increment(1);
    }

    const pendingAttempt = { userDocRef, updates, attemptId, attemptRecord };
    pendingQuestionAttemptRef.current = pendingAttempt;
    setIsAnswered(true);
    setAnswerSaveStatus('saving');

    try {
      await commitQuestionAttempt(pendingAttempt);
      if (pendingQuestionAttemptRef.current === pendingAttempt) {
        pendingQuestionAttemptRef.current = null;
        setAnswerSaveStatus('saved');
      }
      return true;
    } catch (error) {
      if (pendingQuestionAttemptRef.current === pendingAttempt) {
        setAnswerSaveStatus('error');
        showAttemptSaveError(error);
      }
      return false;
    }
  };

  const retryQuestionAttempt = async () => {
    const pendingAttempt = pendingQuestionAttemptRef.current;
    if (!pendingAttempt || answerSaveStatus === 'saving') return;

    setAnswerSaveStatus('saving');
    try {
      await commitQuestionAttempt(pendingAttempt);
      if (pendingQuestionAttemptRef.current === pendingAttempt) {
        pendingQuestionAttemptRef.current = null;
        setAnswerSaveStatus('saved');
        setFeedback({
          type: pendingAttempt.attemptRecord.isCorrect ? 'success' : 'error',
          message: pendingAttempt.attemptRecord.isCorrect
            ? 'Answer saved! Great work!'
            : 'Answer saved. Keep practicing!',
        });
      }
    } catch (error) {
      if (pendingQuestionAttemptRef.current === pendingAttempt) {
        setAnswerSaveStatus('error');
        showAttemptSaveError(error);
      }
    }
  };

  useEffect(() => {
    if (enrolledClasses.length === 0) {
      classGradeSelectionRef.current = null;
      return;
    }
    const savedClassId = userData?.selectedQuizClassId;
    const savedClass = savedClassId
      ? enrolledClasses.find((classItem) => classItem.id === savedClassId)
      : null;

    if (savedClass && !selectedQuizClassIds.includes(savedClassId)) {
      setSelectedQuizClassIds([savedClassId]);
      return;
    }

    const selectedClasses = enrolledClasses.filter((classItem) =>
      selectedQuizClassIds.includes(classItem.id)
    );
    const classesToInferFrom = selectedClasses.length > 0 ? selectedClasses : enrolledClasses;
    const selectedGrades = Array.from(new Set(
      classesToInferFrom
        .map((classItem) => normalizeClassGrade(classItem.gradeLevel || classItem.grade))
        .filter(Boolean)
    ));
    const classGradeSelection = classesToInferFrom
      .map((classItem) => `${classItem.id}:${normalizeClassGrade(classItem.gradeLevel || classItem.grade) || ''}`)
      .sort()
      .join('|');

    if (classGradeSelection === classGradeSelectionRef.current) {
      return;
    }
    classGradeSelectionRef.current = classGradeSelection;

    if (selectedGrades.length === 1 && selectedGrades[0] !== selectedGrade) {
      gradeChangeInProgressRef.current = true;
      setSelectedGrade(selectedGrades[0]);
      setUserData((prev) => (prev ? { ...prev, selectedGrade: selectedGrades[0] } : prev));
      if (user) {
        const userDocRef = getUserDocRef(user.uid);
        if (userDocRef) {
          updateDoc(userDocRef, { selectedGrade: selectedGrades[0] })
            .catch((error) => {
              console.warn('Could not persist class-derived grade selection:', error);
            })
            .finally(() => {
              setTimeout(() => {
                gradeChangeInProgressRef.current = false;
              }, 1000);
            });
          return;
        }
      }
      setTimeout(() => {
        gradeChangeInProgressRef.current = false;
      }, 1000);
    }
  }, [enrolledClasses, selectedGrade, selectedQuizClassIds, user, userData?.selectedQuizClassId]);

  const mergeSelectedClassRestrictions = useCallback((selectedClasses) => {
    if (!selectedClasses.length) {
      return null;
    }

    const restrictedTopics = new Set();
    selectedClasses.forEach((classItem) => {
      Object.keys(normalizeAllowedSubtopicsByTopic(classItem.allowedSubtopicsByTopic)).forEach((topic) => {
        restrictedTopics.add(topic);
      });
    });

    const merged = {};
    restrictedTopics.forEach((topic) => {
      const hasUnrestrictedClass = selectedClasses.some((classItem) => {
        const restrictionsByTopic = normalizeAllowedSubtopicsByTopic(classItem.allowedSubtopicsByTopic);
        const subtopics = normalizeAllowedSubtopics(restrictionsByTopic[topic]);
        return subtopics.length === 0;
      });

      if (hasUnrestrictedClass) {
        return;
      }

      merged[topic] = Array.from(new Set(
        selectedClasses.flatMap((classItem) => {
          const restrictionsByTopic = normalizeAllowedSubtopicsByTopic(classItem.allowedSubtopicsByTopic);
          return normalizeAllowedSubtopics(restrictionsByTopic[topic]);
        })
      ));
    });

    return Object.keys(merged).length > 0 ? merged : null;
  }, []);
  const [fillInResults, setFillInResults] = useState([]); // Array of booleans for each blank

  const [difficulty, setDifficulty] = useState(0.5);
  const [lastAskedComplexityByTopic, setLastAskedComplexityByTopic] = useState(
    {}
  );

  const questionStartTime = useRef(null);
  const quizContainerRef = useRef(null);

  // Utility: convert simple a/b patterns to TeX fractions for display
  const formatMathText = (text) => {
    if (typeof text !== "string") return text;
    const normalizedText = text
      .replace(/\\\\\(/g, "\\(")
      .replace(/\\\\\)/g, "\\)")
      .replace(/\\\\\[/g, "\\[")
      .replace(/\\\\\]/g, "\\]")
      .replace(/\\\\(frac|times|div|cdot|pi|theta|alpha|beta|gamma|sqrt|left|right|text|degree)/g, "\\$1");

    // Replace bare fractions with TeX inline form \(\frac{a}{b}\)
    return normalizedText.replace(
      /(?<![\\\d])\b(\d+)\s*\/\s*(\d+)\b/g,
      (_, a, b) => `\\(\\frac{${a}}{${b}}\\)`
    );
  };

  const resumePausedQuiz = useCallback((topic) => {
    const pausedData = userData?.pausedQuizzes?.[topic];
    if (!pausedData) return;

    quizFinishedRef.current = false;
    setCurrentTopic(topic);
    setCurrentQuiz(pausedData.questions);
    // Re-apply the topic's display hook (e.g. regenerate geometry diagram
    // SVGs) to persisted questions. Replaces QuizView's render-time refresh;
    // the functional set only swaps if the quiz hasn't changed meanwhile.
    prepareQuestionsForDisplay(topic, pausedData.questions)
      .then((prepared) => {
        if (prepared === pausedData.questions) return;
        setCurrentQuiz((current) => (current === pausedData.questions ? prepared : current));
      })
      .catch((error) => {
        console.warn('Failed to apply display hooks to resumed quiz:', error);
      });
    setCurrentQuestionIndex(pausedData.index);
    setScore(pausedData.score);
    questionStartTime.current = Date.now();
    setStoryCreatedForCurrentQuiz(false); // Reset story creation status for resumed quiz
    // Reset story state
    setStoryData(null);
    setShowStoryHint(false);
    setShowStoryAnswer(false);

    // Clear transient quiz state so previous feedback/answers don't carry over
    // Use helper to centralize logic and make it testable
    resetTransientQuizState({
      setFeedback,
      setIsAnswered,
      setUserAnswer,
      setWriteInAnswer,
      setFillInAnswers,
      setFillInResults,
      setDrawingFeedback,
      setShowHint,
    });
    pendingQuestionAttemptRef.current = null;
    answerSubmissionInFlightRef.current = false;
    setAnswerSaveStatus('idle');
  }, [userData]);

  useEffect(() => {
    const warnAboutUnsavedAnswer = (event) => {
      if (answerSaveStatus !== 'saving' && answerSaveStatus !== 'error') return;
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', warnAboutUnsavedAnswer);
    return () => window.removeEventListener('beforeunload', warnAboutUnsavedAnswer);
  }, [answerSaveStatus]);

  // Load store images from Firebase Storage on component mount
  // Skip or delay in test environments to speed up tests
  useEffect(() => {
    const loadImages = async () => {
      // Check if we're in a test environment (Playwright sets window.navigator.webdriver)
      const isTestEnv = typeof window !== 'undefined' && (
        window.navigator?.webdriver || 
        window.__playwright || 
        window.__PW_internal ||
        document.documentElement.getAttribute('webdriver')
      );
      
      // In test environments, use cached data immediately or skip loading
      if (isTestEnv) {
        // Try to get cached data first
        const cached = getCachedStoreImages();
        if (cached !== null && cached.length > 0) {
          const normalizedImages = cached.map(item => ({
            ...item,
            theme: item.theme?.toLowerCase()
          }));
          setStoreItems(normalizedImages);
          if (process.env.NODE_ENV !== 'production') {
            console.log(`[MainApp] Using cached store images (${normalizedImages.length} items) in test mode`);
          }
          return;
        }
        // If no cache, set empty array to avoid blocking tests
        setStoreItems([]);
        if (process.env.NODE_ENV !== 'production') {
          console.log('[MainApp] Skipping store images load in test mode');
        }
        return;
      }
      
      // Normal loading for non-test environments
      try {
        const images = await loadStoreImages();
        // Normalize theme names to lowercase for consistency
        const normalizedImages = images.map(item => ({
          ...item,
          theme: item.theme?.toLowerCase()
        }));
        setStoreItems(normalizedImages);
        if (process.env.NODE_ENV !== 'production') {
          console.log(`[MainApp] Loaded ${normalizedImages.length} store images`);
        }
      } catch (error) {
        console.error('[MainApp] Error loading store images:', error);
        // Set empty array as fallback to prevent crashes
        setStoreItems([]);
      }
    };
    loadImages();
  }, []);
  // Sync storeTheme with available themes when storeItems changes
  useEffect(() => {
    if (storeItems.length > 0) {
      const availableThemes = [...new Set(storeItems.map((item) => item.theme?.toLowerCase()).filter(Boolean))];
      // If current theme doesn't exist in available themes, set to first available theme
      if (!availableThemes.includes(storeTheme) && availableThemes.length > 0) {
        setStoreTheme(availableThemes[0]);
      }
    }
  }, [storeItems, storeTheme]);

  // Auto-render KaTeX inside the active quiz/results container when content changes
  // KaTeX CSS + JS are loaded dynamically to avoid bloating the initial bundle.
  //
  // Deps intentionally exclude `userAnswer` and `fillInAnswers`: the rendered
  // math lives in the question prompt, hints and feedback — none of which
  // change as the student types. Re-running on every keystroke forced a full
  // DOM walk of the quiz container plus delimiter regex scan, which is
  // visibly janky on low-end tablets during fill-in questions.
  useEffect(() => {
    const shouldRenderMath = (
      quizState === APP_STATES.IN_PROGRESS ||
      quizState === APP_STATES.RESULTS
    );

    if (shouldRenderMath && quizContainerRef.current) {
      Promise.all([
        import('katex/dist/katex.min.css'),
        import('katex/contrib/auto-render'),
      ]).then(([, autoRenderModule]) => {
        if (quizContainerRef.current) {
          try {
            autoRenderModule.default(quizContainerRef.current, {
              delimiters: [
                { left: "$$", right: "$$", display: true },
                { left: "\\(", right: "\\)", display: false },
                { left: "\\[", right: "\\]", display: true },
              ],
              throwOnError: false,
            });
          } catch (e) {
            // eslint-disable-next-line no-console
            console.warn("KaTeX render error:", e);
          }
        }
      });
    }
  }, [quizState, currentQuestionIndex, currentQuiz, isAnswered, feedback, drawingFeedback]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep quizState in sync with the current route (used by tutorial + KaTeX effect)
  useEffect(() => {
    const effectivePath = location.pathname.startsWith('/app')
      ? location.pathname.slice('/app'.length) || '/'
      : location.pathname;

    if (effectivePath.startsWith('/quiz/')) {
      setQuizState(APP_STATES.IN_PROGRESS);
    } else if (effectivePath.startsWith('/results/')) {
      setQuizState(APP_STATES.RESULTS);
    } else if (effectivePath.startsWith('/store')) {
      setQuizState(APP_STATES.STORE);
    } else if (effectivePath.startsWith('/dashboard')) {
      setQuizState(APP_STATES.DASHBOARD);
    } else {
      setQuizState(APP_STATES.TOPIC_SELECTION);
    }
  }, [location.pathname]);

  // Handle routing logic (Quiz, Results, Modals) to avoid component-in-component re-mounting issues
  useEffect(() => {
    const effectivePath = location.pathname.startsWith('/app')
      ? location.pathname.slice('/app'.length) || '/'
      : location.pathname;

    // 1. Quiz Route Logic
    if (effectivePath.startsWith('/quiz/')) {
      const parts = effectivePath.split('/');
      // /quiz/:topic or /quiz/:topic/explain or /quiz/:topic/sketch
      const topicParam = parts[2];
      if (topicParam) {
        const t = decodeTopicFromPath(topicParam);
        
        // Sync topic
        if (currentTopic !== t) setCurrentTopic(t);

        // Handle Explain/Sketch sub-routes
        const isExplain = parts[3] === 'explain';
        const isSketch = parts[3] === 'sketch';

        if (isExplain) {
          if (!modalTitle && !modalReactComponent && !generatedContent && !storyData && !isGenerating) {
            navigateApp(`/quiz/${encodeTopicForPath(t)}`, { replace: true });
          }
        } else if (!isSketch) {
          // Main Quiz Route Logic
          const fromResumeModal = location.state?.fromResumeModal;
          const cameFromResume = !!fromResumeModal;
          const pausedQuizData = userData?.pausedQuizzes?.[t];
          const hasPausedQuestions = (pausedQuizData?.questions || []).length > 0;

          // Check if we have questions for the CORRECT topic
          // We need to check both currentTopic AND that currentQuiz questions match the topic
          // Note: currentTopic may be stale (set by setCurrentTopic but not yet applied)
          // So we also check if currentQuiz[0] has a matching topic/concept if available
          const quizMatchesTopic = currentQuiz && currentQuiz.length > 0 && (
            currentTopic === t || 
            // Fallback: check if the first question's topic matches (for generated questions)
            currentQuiz[0]?.topic === t ||
            currentQuiz[0]?.concept === t
          );

          // If quiz matches topic, clear the init flag (quiz was loaded successfully)
          if (quizMatchesTopic && quizInitInProgressRef.current) {
            quizInitInProgressRef.current = false;
          }

          // If we have no questions loaded for this topic and not currently loading, decide where to pull them from
          if (!quizMatchesTopic && !quizInitInProgressRef.current) {
            quizInitInProgressRef.current = true;

            (async () => {
              try {
                if (pausedQuizData && hasPausedQuestions && !cameFromResume) {
                  navigateApp(`/resume/${encodeTopicForPath(t)}`, { replace: true });
                  return;
                }

                if (cameFromResume && pausedQuizData && hasPausedQuestions) {
                  resumePausedQuiz(t);
                  return;
                }
                
                // If we get here with no quiz for this topic and didn't come from resume,
                // it means direct URL navigation without quiz data - redirect to topic selection
                // The user should select a topic to start a quiz properly
                if (!quizMatchesTopic && !hasPausedQuestions) {
                  navigateApp('/', { replace: true });
                }
              } finally {
                quizInitInProgressRef.current = false;
              }
            })();
          }
        }
      }
    } 
    // 2. Results Route Logic
    else if (effectivePath.startsWith('/results/')) {
      const parts = effectivePath.split('/');
      const topicParam = parts[2];
      if (topicParam) {
        const t = decodeTopicFromPath(topicParam);
        if (t && currentTopic !== t) setCurrentTopic(t);
        
        // Handle Story sub-route
        const isStory = parts[3] === 'story';
        if (isStory) {
           if (!modalTitle && !modalReactComponent && !generatedContent && !storyData && !isGenerating) {
            navigateApp(`/results/${encodeTopicForPath(t)}`, { replace: true });
          }
        } else {
          if (!currentQuiz || currentQuiz.length === 0) {
            navigateApp('/', { replace: true });
          }
        }
      }
    }
  }, [location.pathname, location.state, currentQuiz, userData, currentTopic, navigateApp, resumePausedQuiz, modalTitle, modalReactComponent, generatedContent, storyData, isGenerating]);

  const updateDifficulty = (score, numQuestions) => {
    const newDifficulty = Math.min(
      1,
      Math.max(0, difficulty + (score / numQuestions - 0.75) / 10)
    );
    setDifficulty(newDifficulty);
  };

  // --- Firebase Auth and Data Loading ---
  useEffect(() => {
    let unsubscribeSnapshot = () => {};
    let unsubscribeEnrollment = () => {};

    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      unsubscribeSnapshot(); // Clean up previous listener if user changes
      unsubscribeEnrollment();

      if (currentUser) {
        setUser(currentUser);

        // Temporary: Expose auth objects globally for testing
        // Remove this in production
        if (process.env.NODE_ENV === "development") {
          window.firebaseAuth = auth;
          window.currentUser = currentUser;
          console.log("🧪 Firebase auth exposed for testing:", currentUser.uid);
        }

        const userDocRef = getUserDocRef(currentUser.uid);

        unsubscribeSnapshot = onSnapshot(
          userDocRef,
          (docSnap) => {
            if (docSnap.exists()) {
              const data = docSnap.data();
              const today = getTodayDateString();
              const updatePayload = {};
              let needsUpdate = false;

              // Migration: Set selectedGrade if missing (users predating
              // grade selection were on the legacy G3-era app)
              if (!data.selectedGrade) {
                data.selectedGrade = LEGACY_GRADE_KEY;
                updatePayload.selectedGrade = LEGACY_GRADE_KEY;
                needsUpdate = true;
              }

              // Migration: dailyGoals → dailyGoalsByGrade (old goals belong
              // to the legacy grade; every other grade starts with defaults)
              if (data.dailyGoals && !data.dailyGoalsByGrade) {
                const dailyGoalsByGrade = {
                  [LEGACY_GRADE_KEY]: { ...data.dailyGoals },
                };
                getAllGrades().forEach((grade) => {
                  if (grade.key === LEGACY_GRADE_KEY) return;
                  dailyGoalsByGrade[grade.key] = {};
                  getTopicNamesForGrade(grade.key).forEach((topic) => {
                    dailyGoalsByGrade[grade.key][topic] = DEFAULT_DAILY_GOAL;
                  });
                });

                data.dailyGoalsByGrade = dailyGoalsByGrade;
                updatePayload.dailyGoalsByGrade = dailyGoalsByGrade;
                needsUpdate = true;
              }

              // Migration: progress → progressByGrade (existing progress data
              // belongs to the legacy grade; other grades start empty)
              if (data.progress && !data.progressByGrade) {
                const progressByGrade = {};

                Object.keys(data.progress).forEach((date) => {
                  progressByGrade[date] = {
                    [LEGACY_GRADE_KEY]: { ...data.progress[date] },
                  };
                  if (!progressByGrade[date][LEGACY_GRADE_KEY].all) {
                    progressByGrade[date][LEGACY_GRADE_KEY].all = {
                      correct: 0,
                      incorrect: 0,
                      timeSpent: 0,
                    };
                  }

                  getAllGrades().forEach((grade) => {
                    if (grade.key === LEGACY_GRADE_KEY) return;
                    const gradeProgress = {
                      all: { correct: 0, incorrect: 0, timeSpent: 0 },
                    };
                    getTopicNamesForGrade(grade.key).forEach((topic) => {
                      gradeProgress[sanitizeTopicName(topic)] = {
                        correct: 0,
                        incorrect: 0,
                      };
                    });
                    progressByGrade[date][grade.key] = gradeProgress;
                  });
                });

                data.progressByGrade = progressByGrade;
                updatePayload.progressByGrade = progressByGrade;
                needsUpdate = true;
              }

              // Ensure today exists in progressByGrade for every grade
              if (!data.progressByGrade?.[today]) {
                const initialTodayProgress = {};
                getAllGrades().forEach((grade) => {
                  const gradeProgress = {
                    all: { correct: 0, incorrect: 0, timeSpent: 0 },
                  };
                  getTopicNamesForGrade(grade.key).forEach((topic) => {
                    gradeProgress[sanitizeTopicName(topic)] = {
                      correct: 0,
                      incorrect: 0,
                    };
                  });
                  initialTodayProgress[grade.key] = gradeProgress;
                });

                if (!data.progressByGrade) {
                  data.progressByGrade = {};
                }
                data.progressByGrade[today] = initialTodayProgress;
                updatePayload[`progressByGrade.${today}`] =
                  initialTodayProgress;
                needsUpdate = true;
              }

              // Legacy compatibility: ensure old progress field exists for today if needed
              if (!data.progress?.[today]) {
                const initialTodayProgress = {
                  all: { correct: 0, incorrect: 0, timeSpent: 0 },
                };
                if (!data.progress) {
                  data.progress = {};
                }
                data.progress[today] = initialTodayProgress;
                updatePayload[`progress.${today}`] = initialTodayProgress;
                needsUpdate = true;
              }

              // Ensure we have a stored lastAskedComplexityByTopic map
              if (!data.lastAskedComplexityByTopic) {
                data.lastAskedComplexityByTopic = {};
                updatePayload.lastAskedComplexityByTopic = {};
                needsUpdate = true;
              }

              // Reward character profile defaults for the 3D store.
              // A missing selection, or one pointing at a retired character
              // (no longer offered in the store), resets to the default.
              if (
                !data.selectedCharacterId ||
                resolveSelectedCharacterId(data.selectedCharacterId) !== data.selectedCharacterId
              ) {
                data.selectedCharacterId = DEFAULT_CHARACTER_ID;
                updatePayload.selectedCharacterId = DEFAULT_CHARACTER_ID;
                needsUpdate = true;
              }

              if (!Array.isArray(data.ownedCharacters)) {
                const ownedCharacters = [
                  ...new Set([
                    DEFAULT_CHARACTER_ID,
                    data.selectedCharacterId || DEFAULT_CHARACTER_ID,
                  ]),
                ];
                data.ownedCharacters = ownedCharacters;
                updatePayload.ownedCharacters = ownedCharacters;
                needsUpdate = true;
              }

              if (!Array.isArray(data.ownedAccessories)) {
                data.ownedAccessories = [];
                updatePayload.ownedAccessories = [];
                needsUpdate = true;
              }

              if (!Array.isArray(data.ownedCharacterSkills)) {
                data.ownedCharacterSkills = [];
                updatePayload.ownedCharacterSkills = [];
                needsUpdate = true;
              }

              if (!data.equippedAccessories) {
                data.equippedAccessories = {};
                updatePayload.equippedAccessories = {};
                needsUpdate = true;
              }

              // Set selectedGrade state from userData
              // When a local grade change is in progress, ignore snapshot-driven changes briefly to avoid UI flip-flop
              if (data.selectedGrade) {
                if (!gradeChangeInProgressRef.current) {
                  setSelectedGrade(data.selectedGrade);
                } else {
                  // Ignore incoming selectedGrade while a user-initiated change is pending
                  console.debug('Ignoring incoming selectedGrade update while local grade change in progress');
                }
              }

              setUserData({ ...data });
              // keep local state in sync
              setLastAskedComplexityByTopic(
                data.lastAskedComplexityByTopic || {}
              );

              if (needsUpdate) {
                updateDoc(userDocRef, updatePayload);
              }

              // Ensure ownedBackgrounds exists to prevent crashes
              if (!data.ownedBackgrounds) {
                data.ownedBackgrounds = ['default'];
                updateDoc(userDocRef, { ownedBackgrounds: ['default'] });
              }
            } else {
              const today = getTodayDateString();

              // Initialize goals and progress for every grade
              const defaultGradeKey = getDefaultGradeKey();
              const dailyGoalsByGrade = {};
              const progressByGrade = { [today]: {} };
              getAllGrades().forEach((grade) => {
                dailyGoalsByGrade[grade.key] = {};
                const gradeProgress = {
                  all: { correct: 0, incorrect: 0, timeSpent: 0 },
                };
                getTopicNamesForGrade(grade.key).forEach((topic) => {
                  dailyGoalsByGrade[grade.key][topic] = DEFAULT_DAILY_GOAL;
                  gradeProgress[sanitizeTopicName(topic)] = {
                    correct: 0,
                    incorrect: 0,
                  };
                });
                progressByGrade[today][grade.key] = gradeProgress;
              });

              const initialData = {
                coins: 0,
                selectedGrade: defaultGradeKey,
                dailyGoalsByGrade,
                progressByGrade,
                // Legacy fields for backward compatibility (pinned to the
                // historical G3-era data model, not the default grade)
                dailyGoals: dailyGoalsByGrade[LEGACY_GRADE_KEY] || {},
                progress: {
                  [today]: progressByGrade[today][LEGACY_GRADE_KEY] || {
                    all: { correct: 0, incorrect: 0, timeSpent: 0 },
                  },
                },
                pausedQuizzes: {},
                ownedBackgrounds: ["default"],
                activeBackground: "default",
                selectedCharacterId: DEFAULT_CHARACTER_ID,
                ownedCharacters: [DEFAULT_CHARACTER_ID],
                ownedAccessories: [],
		                ownedCharacterSkills: [],
		                equippedAccessories: {},
	                dailyStories: { [today]: {} },
	                questionSummary: { total: 0, correct: 0, latestActivity: null },
	                questionStatsByDate: {},
	                lastAskedComplexityByTopic: {},
                createdAt: new Date().toISOString(),
                role: "student",
                displayName: "Young Mathematician",
                // Add other initial fields as needed
                email: currentUser.isAnonymous
                  ? null
                  : currentUser.email || null,
              };
              setDoc(userDocRef, initialData)
                .then(() => {
                  setUserData(initialData);
                  setSelectedGrade(defaultGradeKey);
                })
                .catch((error) => {
                  console.error("Failed to create user document:", error);
                  setUserData(initialData);
                  setSelectedGrade(defaultGradeKey);
                });
              setLastAskedComplexityByTopic({});
            }
          },
          (error) => {
            console.error("Firestore snapshot error:", error);
          }
        );

        // Subscribe to class enrollment using classStudents as the only source of truth
        try {
          const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
          const enrollmentsRef = collection(db, 'artifacts', appId, 'classStudents');
          const q = query(enrollmentsRef, where('studentId', '==', currentUser.uid));
          unsubscribeEnrollment = onSnapshot(
            q,
            async (snap) => {
              if (snap.empty) {
                setIsEnrolled(false);
                setEnrolledClasses([]);
                setSelectedQuizClassIds([]);
                return;
              }

              const enrollmentDetails = await Promise.all(
                snap.docs.map(async (enrollmentDoc) => {
                  const enrollmentData = enrollmentDoc.data();
                  const classDocRef = doc(db, 'artifacts', appId, 'classes', enrollmentData.classId);
                  const classDoc = await getDoc(classDocRef);
                  if (!classDoc.exists()) {
                    return null;
                  }

                  return {
                    id: enrollmentData.classId,
                    enrollmentId: enrollmentDoc.id,
                    allowedSubtopicsByTopic: enrollmentData.allowedSubtopicsByTopic || {},
                    ...classDoc.data(),
                  };
                })
              );

              const nextEnrolledClasses = enrollmentDetails
                .filter(Boolean)
                .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

              setIsEnrolled(nextEnrolledClasses.length > 0);
              setEnrolledClasses(nextEnrolledClasses);
              const classesById = new Map(
                nextEnrolledClasses.map((classItem) => [classItem.id, classItem])
              );
              const preferredGrade = normalizeClassGrade(
                nextEnrolledClasses[0]?.gradeLevel || nextEnrolledClasses[0]?.grade
              );
              setSelectedQuizClassIds((prev) => {
                const validIds = new Set(nextEnrolledClasses.map((classItem) => classItem.id));
                const filtered = prev.filter((id) => validIds.has(id));
                if (filtered.length > 0) {
                  const firstSelectedGrade = normalizeClassGrade(
                    classesById.get(filtered[0])?.gradeLevel || classesById.get(filtered[0])?.grade
                  );
                  return firstSelectedGrade
                    ? filtered.filter((id) => (
                      normalizeClassGrade(classesById.get(id)?.gradeLevel || classesById.get(id)?.grade) === firstSelectedGrade
                    ))
                    : filtered;
                }

                if (preferredGrade) {
                  return nextEnrolledClasses
                    .filter((classItem) => normalizeClassGrade(classItem.gradeLevel || classItem.grade) === preferredGrade)
                    .map((classItem) => classItem.id);
                }

                return nextEnrolledClasses.map((classItem) => classItem.id);
              });
            },
            (err) => {
              console.warn('Enrollment subscription error:', err);
              setIsEnrolled(false);
              setEnrolledClasses([]);
              setSelectedQuizClassIds([]);
            }
          );
        } catch (e) {
          console.warn('Failed to subscribe to enrollment:', e);
          setIsEnrolled(false);
          setEnrolledClasses([]);
          setSelectedQuizClassIds([]);
        }
      } else {
        setUser(null);
        setUserData(null);
        // Only sign in anonymously if not on a restricted page
        if (!window.location.pathname.includes('/admin') && !window.location.pathname.includes('/teacher')) {
          try {
            if (
              typeof __initial_auth_token !== "undefined" &&
              __initial_auth_token
            ) {
              await signInWithCustomToken(auth, __initial_auth_token);
            } else {
              await signInAnonymously(auth);
            }
          } catch (error) {
            console.error("Firebase sign-in error:", error);
          }
        }
      }
    });

    return () => {
      unsubscribeAuth();
      unsubscribeSnapshot();
      unsubscribeEnrollment();
    };
  }, []);

  // --- Quiz Logic ---
  const handleTopicSelection = async (topic) => {
    const { availableTopics } = getTopicAvailability(userData, selectedGrade);

    if (!availableTopics.includes(topic)) {
      setFeedback({
        message: `Complete other topics first before returning to ${topic}!`,
        type: "error",
      });
      setTimeout(() => setFeedback(null), 3000);
      return;
    }

    // Only show resume modal if there are actually paused questions for this topic
    const pausedQuizData = userData?.pausedQuizzes?.[topic];
    const hasPausedQuestions = pausedQuizData && (pausedQuizData.questions || []).length > 0;
    
    if (hasPausedQuestions) {
      navigateApp(`/resume/${encodeTopicForPath(topic)}`);
      return;
    }

    // Set flag before starting quiz to prevent useEffect from interfering
    // The flag will be cleared by the useEffect once it sees the quiz is properly loaded
    quizInitInProgressRef.current = true;
    await startNewQuiz(topic);
    navigateApp(`/quiz/${encodeTopicForPath(topic)}`);
  };

  const startNewQuiz = async (topic) => {
    // Step-by-step logs are useful during a slow-quiz debug session but they
    // ship to every student's console in production on every quiz start.
    // Gate them so the production console stays quiet.
    const debugLog = (...args) => {
      if (process.env.NODE_ENV !== 'production') {
        console.log(...args);
      }
    };
    debugLog('[startNewQuiz] Starting new quiz for topic:', topic);
    quizFinishedRef.current = false;
    setCurrentTopic(topic);

    // Clear any paused quiz for this topic. Firestore write promises resolve
    // only on server acknowledgement, so awaiting them here stalled quiz start
    // on slow or flaky connections; the write is queued locally either way.
    if (user && userData?.pausedQuizzes?.[topic]) {
      debugLog('[startNewQuiz] Clearing paused quiz');
      const userDocRef = getUserDocRef(user.uid);
      if (userDocRef) {
        updateDoc(userDocRef, {
          [`pausedQuizzes.${topic}`]: null,
        }).catch((e) => console.warn('Could not clear paused quiz:', e));
      }
    }

    debugLog('[startNewQuiz] Fetching history');
    // Quiz adaptation only uses history for the selected topic. Avoid loading a
    // student's entire attempts collection before showing the first question.
    const answered = await getQuestionHistory(
      user.uid,
      topic,
      userData?.answeredQuestions || []
    );
    const answeredQuestionIds = userData?.answeredQuestionBankQuestions || [];
    
    // Get selected classIds, merged class configuration, and enrollment subtopic restrictions
    const selectedClasses = enrolledClasses.filter((classItem) =>
      selectedQuizClassIds.includes(classItem.id)
    );
    const classesMatchingSelectedGrade = enrolledClasses.filter((classItem) =>
      normalizeClassGrade(classItem.gradeLevel || classItem.grade) === selectedGrade
    );
    const classesForQuiz = selectedClasses.length > 0
      ? selectedClasses
      : (classesMatchingSelectedGrade.length > 0 ? classesMatchingSelectedGrade : enrolledClasses);
    const selectedClassIds = classesForQuiz.map((classItem) => classItem.id);
    let questionBankProbability = 0.7; // Default 70%
    let allowedSubtopicsByTopic = null;
    let tagMasteryThreshold = 3; // Default: retire tagged questions after 3 correct
    const appIdForQuiz = typeof __app_id !== "undefined" ? __app_id : "default-app-id";

    if (classesForQuiz.length > 0) {
      const configuredProbabilities = classesForQuiz
        .map((classItem) => classItem.questionBankProbability)
        .map(normalizeQuestionBankProbability)
        .filter((value) => typeof value === 'number');
      if (configuredProbabilities.length > 0) {
        const totalProbability = configuredProbabilities.reduce((sum, value) => sum + value, 0);
        questionBankProbability = Math.max(0, Math.min(1, totalProbability / configuredProbabilities.length));
      }

      const configuredThresholds = classesForQuiz
        .map((classItem) => classItem.questionMasteryThreshold)
        .filter((value) => typeof value === 'number');
      if (configuredThresholds.length > 0) {
        tagMasteryThreshold = Math.max(...configuredThresholds.map((value) => Math.max(1, value)));
      }

      allowedSubtopicsByTopic = mergeSelectedClassRestrictions(classesForQuiz);

      if (process.env.NODE_ENV === 'development') {
        console.log('[startNewQuiz] Using selected classes for quiz:', {
          classIds: selectedClassIds,
          questionBankProbability,
          tagMasteryThreshold,
          allowedSubtopicsByTopic,
        });
      }
    }

    // Adapt and compute per-topic target complexity
    const adapted = adaptAnsweredHistory(answered, user?.uid);
    const lastAsked = lastAskedComplexityByTopic[topic];
    const target = nextTargetComplexity({
      history: adapted,
      topic,
      mode: "progressive",
      lastAskedComplexity: lastAsked,
    });

    // Optional: expose diagnostics in dev
    if (process.env.NODE_ENV === "development") {
      try {
        window.__complexityDiagnostics = {
          target,
          perTopic: computePerTopicComplexity(adapted),
          ranked: rankQuestionsByComplexity(adapted).slice(0, 20),
        };
        // eslint-disable-next-line no-console
        console.log("💡 Complexity target for", topic, "=>", target);
      } catch (e) {}
    }

    // Remember last asked per topic, set difficulty, and persist to Firestore
    setLastAskedComplexityByTopic((prev) => ({ ...prev, [topic]: target }));
    const complexityDocRef = getUserDocRef(user.uid);
    if (complexityDocRef) {
      // Not awaited: see the paused-quiz write above.
      updateDoc(complexityDocRef, {
        [`lastAskedComplexityByTopic.${topic}`]: target,
      }).catch((e) => {
        // eslint-disable-next-line no-console
        console.warn("Could not persist lastAskedComplexityByTopic:", e);
      });
    }
    setDifficulty(target);

    // Get goals for the selected grade
    const dailyGoalsForGrade =
      userData?.dailyGoalsByGrade?.[selectedGrade] ||
      userData?.dailyGoals ||
      {};

    debugLog('[startNewQuiz] Generating questions');
    const tagMastery = userData?.questionMastery || {};
    const newQuestions = await generateQuizQuestions(
      topic,
      dailyGoalsForGrade,
      answered,
      target,
      selectedGrade,
      user.uid,
      selectedClassIds,
      answeredQuestionIds,
      appIdForQuiz,
      questionBankProbability,
      allowedSubtopicsByTopic,
      tagMastery,
      tagMasteryThreshold
    );
    debugLog('[startNewQuiz] Questions generated:', newQuestions?.length);
    setCurrentQuiz(newQuestions);
    questionStartTime.current = Date.now();
    setCurrentQuestionIndex(0);
    setScore(0);
    resetQuestionState();
    setStoryCreatedForCurrentQuiz(false); // Reset story creation status for new quiz
    // Reset story state
    setStoryData(null);
    setShowStoryHint(false);
    setShowStoryAnswer(false);
    debugLog('[startNewQuiz] Quiz setup complete');
  };

  const pauseQuiz = useCallback(async () => {
    if (!user) return;

    if (!currentTopic || !currentQuiz || currentQuiz.length === 0) {
      return;
    }

    const userDocRef = getUserDocRef(user.uid);
    const pausedQuizData = {
      questions: currentQuiz,
      index: currentQuestionIndex,
      score: score,
    };
    await updateDoc(userDocRef, {
      [`pausedQuizzes.${currentTopic}`]: pausedQuizData,
    });

    // Optimistically update local state to avoid race conditions
    setUserData(prev => ({
      ...prev,
      pausedQuizzes: {
        ...prev?.pausedQuizzes,
        [currentTopic]: pausedQuizData
      }
    }));

    // Reset story UI state
    setStoryData(null);
    setShowStoryHint(false);
    setShowStoryAnswer(false);
  }, [user, currentQuiz, currentQuestionIndex, score, currentTopic]);

  // Pause/persist quiz when navigating away from /quiz/* (but not when going to results)
  const lastPathRef = useRef(location.pathname);
  useEffect(() => {
    const prev = lastPathRef.current;
    const next = location.pathname;
    const stripBase = (p) => (p.startsWith('/app') ? p.slice('/app'.length) || '/' : p);
    const prevPath = stripBase(prev);
    const nextPath = stripBase(next);
    const wasQuiz = prevPath.startsWith('/quiz/');
    const isQuiz = nextPath.startsWith('/quiz/');
    const goingToResults = nextPath.startsWith('/results/');

    if (wasQuiz && !isQuiz && !goingToResults) {
      pauseQuiz();
    }

    lastPathRef.current = next;
  }, [location.pathname, pauseQuiz]);

  const handleAnswer = (option) => {
    if (isAnswered) return;
    setUserAnswer(option);
    setStoryData(null);
    setShowStoryHint(false);
    setShowStoryAnswer(false);
  };

  const checkAnswer = async () => {
    if (answerSubmissionInFlightRef.current) return;

    const currentQuestion = currentQuiz[currentQuestionIndex];
    
    // Handle AI-evaluated questions (drawing, write-in, drawing-with-text)
    if (isAIEvaluatedQuestion(currentQuestion)) {
      // Clear any previous AI feedback to avoid showing stale content
      setDrawingFeedback(null);

      // For drawing and drawing-with-text, we need drawingImageBase64
      const needsDrawing = currentQuestion.questionType === 'drawing' || currentQuestion.questionType === 'drawing-with-text';
      // For write-in and drawing-with-text, we need writeInAnswer
      const needsWriteIn = currentQuestion.questionType === 'write-in' || currentQuestion.questionType === 'drawing-with-text';
      
      // Validate required inputs
      if (needsDrawing && !drawingImageBase64) return;
      if (needsWriteIn && !writeInAnswer.trim()) return;
      if (!user) return;
      
      answerSubmissionInFlightRef.current = true;
      setIsValidatingDrawing(true);
      const timeTaken = (Date.now() - questionStartTime.current) / 1000;
      
      try {
        // Call validation endpoint
        const token = await user.getIdToken();
        const response = await fetch('/.netlify/functions/validate-drawing', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            question: currentQuestion.question,
            questionType: currentQuestion.questionType,
            drawingImageBase64: needsDrawing ? drawingImageBase64 : null,
            userWrittenAnswer: needsWriteIn ? writeInAnswer.trim() : null,
            expectedAnswer: currentQuestion.expectedAnswer || null,
            questionId: currentQuestion.id || `${currentQuestion.questionType}_${Date.now()}`
          })
        });
        
        if (!response.ok) {
          let errorMessage = `Validation request failed (${response.status})`;
          try {
            const errorData = await response.json();
            if (errorData?.error) {
              errorMessage = errorData.error;
            }
          } catch (parseJsonError) {
            try {
              const errorText = await response.text();
              if (errorText) {
                errorMessage = `${errorMessage}: ${errorText}`;
              }
            } catch (parseTextError) {
              // Keep fallback message
            }
          }
          throw new Error(errorMessage);
        }
        
        const result = await response.json();
        const isCorrect = result.isCorrect;
        const aiFeedback = result.feedback;
        const imageUrl = result.imageUrl;
        
        setDrawingFeedback(aiFeedback);
        
        // Record the drawing question
        const today = getTodayDateString();
        const userDocRef = getUserDocRef(user.uid);
        if (!userDocRef) return;
        
        const updates = {};
        const sanitizedTopic = sanitizeTopicName(currentTopic);
        
        // Build user answer representation based on question type
        let userAnswerRecord = currentQuestion.questionType;
        if (currentQuestion.questionType === 'drawing-with-text') {
          userAnswerRecord = 'drawing + written answer';
        } else if (currentQuestion.questionType === 'write-in') {
          userAnswerRecord = writeInAnswer.trim();
        }
        
        const questionRecord = {
          id: `${Date.now()}_${currentQuestionIndex}`,
          timestamp: new Date().toISOString(),
          date: today,
          topic: currentTopic,
          grade: selectedGrade,
          question: currentQuestion.question,
          userAnswer: userAnswerRecord,
          isCorrect: isCorrect,
          timeTaken: timeTaken,
          questionType: currentQuestion.questionType,
          ...(needsDrawing && { drawingImageUrl: imageUrl }),
          ...(needsWriteIn && { userWrittenAnswer: writeInAnswer.trim() }),
          aiFeedback: aiFeedback
        };
        
        // Sanitize questionRecord to remove undefined values
        const sanitizedQuestionRecord = sanitizeObject(questionRecord);
        
        // Track answered question bank questions to avoid repeating them
        if (isCorrect && currentQuestion.questionId) {
          // Question is from Firestore question bank
          const currentAnsweredIds = userData?.answeredQuestionBankQuestions || [];
          if (!currentAnsweredIds.includes(currentQuestion.questionId)) {
            updates[`answeredQuestionBankQuestions`] = arrayUnion(currentQuestion.questionId);
          }
        }
        
        // Update progress tracking. Match the fill-in and multiple-choice
        // branches: timeTaken is in SECONDS (not ms), and the legacy
        // `progress.*` paths are only written for the legacy grade. A G4/G5
        // student's drawing or write-in answer must not quietly inflate the
        // legacy counters that drive the home screen for G3 students.
        const allProgress_path = `progress.${today}.all`;
        const topicProgress_path = `progress.${today}.${sanitizedTopic}`;
        const gradeAllProgress_path = `progressByGrade.${today}.${selectedGrade}.all`;
        const gradeTopicProgress_path = `progressByGrade.${today}.${selectedGrade}.${sanitizedTopic}`;

        updates[`${gradeAllProgress_path}.${isCorrect ? 'correct' : 'incorrect'}`] = increment(1);
        updates[`${gradeAllProgress_path}.timeSpent`] = increment(timeTaken);
        updates[`${gradeTopicProgress_path}.${isCorrect ? 'correct' : 'incorrect'}`] = increment(1);
        updates[`${gradeTopicProgress_path}.timeSpent`] = increment(timeTaken);

        if (selectedGrade === LEGACY_GRADE_KEY) {
          updates[`${allProgress_path}.${isCorrect ? 'correct' : 'incorrect'}`] = increment(1);
          updates[`${allProgress_path}.timeSpent`] = increment(timeTaken);
          updates[`${topicProgress_path}.${isCorrect ? 'correct' : 'incorrect'}`] = increment(1);
          updates[`${topicProgress_path}.timeSpent`] = increment(timeTaken);
        }
        
        if (isCorrect) {
          setScore(score + 1);
          updates.coins = increment(1);
          setFeedback({
            type: "success",
            message: "Correct! Well done! 🎉"
          });
        } else {
          setFeedback({
            type: "error",
            message: "Not quite right. Try again next time!"
          });
        }
        
        const saved = await persistQuestionAttempt(userDocRef, updates, sanitizedQuestionRecord);
        setIsValidatingDrawing(false);
        if (!saved) return;
        
      } catch (error) {
        console.error('Error validating AI answer:', {
          questionType: currentQuestion.questionType,
          error
        });
        answerSubmissionInFlightRef.current = false;
        setIsValidatingDrawing(false);
        setIsAnswered(false);
        setFeedback({
          type: "error",
          message: error.message || "Failed to validate AI answer. Please try again."
        });
      }
      return;
    }
    
    // Handle fill-in-the-blanks questions
    if (isFillInTheBlanksQuestion(currentQuestion)) {
      if (!user) return;
      
      // Parse blanks and correct answers
      const blanks = parseBlanks(currentQuestion.question);
      const correctAnswers = parseCorrectAnswers(currentQuestion.correctAnswer);
      
      // Validate blank count matches answer count
      if (!validateBlankAnswerCount(blanks, correctAnswers)) {
        setFeedback({
          message: '⚠️ Question configuration error',
          type: 'error'
        });
        return;
      }
      
      // Check if all blanks are filled
      const allFilled = fillInAnswers.length === blanks.length && 
                       fillInAnswers.every(ans => ans && ans.trim() !== '');
      
      if (!allFilled) {
        setFeedback({
          message: '⚠️ Please fill in all blanks',
          type: 'error'
        });
        return;
      }
      
      answerSubmissionInFlightRef.current = true;
      setIsAnswered(true);
      const timeTaken = (Date.now() - questionStartTime.current) / 1000;
      
      // Validate answers
      const validation = validateFillInAnswers(
        fillInAnswers, 
        correctAnswers, 
        currentQuestion.inputTypes
      );
      
      // Store results for color-coding
      setFillInResults(validation.results);
      
      const isCorrect = validation.allCorrect;
      const today = getTodayDateString();
      const userDocRef = getUserDocRef(user.uid);
      if (!userDocRef) return;
      
      const updates = {};
      
      // Sanitize topic name for Firestore field paths
      const sanitizedTopic = sanitizeTopicName(currentTopic);
      
      // Update both legacy and new progress structures
      const allProgress_path = `progress.${today}.all`;
      const topicProgress_path = `progress.${today}.${sanitizedTopic}`;
      const gradeAllProgress_path = `progressByGrade.${today}.${selectedGrade}.all`;
      const gradeTopicProgress_path = `progressByGrade.${today}.${selectedGrade}.${sanitizedTopic}`;
      
      // Create combined answer string for storage
      const userAnswerString = fillInAnswers.join(' ;; ');
      
      // Create question record for tracking with grade information
      const questionRecord = {
        id: `${Date.now()}_${currentQuestionIndex}`,
        timestamp: new Date().toISOString(),
        date: today,
        topic: currentTopic,
        grade: selectedGrade,
        question: currentQuestion.question,
        userAnswer: userAnswerString,
        isCorrect: isCorrect,
        timeTaken: timeTaken,
        questionType: currentQuestion.questionType,
        correctAnswer: currentQuestion.correctAnswer,
        options: [],
        hint: currentQuestion.hint,
        standard: currentQuestion.standard,
        concept: currentQuestion.concept,
        subtopic: currentQuestion.subtopic,
        fillInResults: validation.results, // Store individual blank results
      };
      
      // Sanitize questionRecord to remove undefined values
      const sanitizedQuestionRecord = sanitizeObject(questionRecord);
      
      const pointsAwarded = currentQuestion.awardPoints || 1;

      // Update progress counters (matching the structure used by regular questions)
      if (isCorrect) {
        updates.coins = increment(pointsAwarded);
        updates[`${gradeAllProgress_path}.correct`] = increment(1);
        updates[`${gradeTopicProgress_path}.correct`] = increment(1);

        if (selectedGrade === LEGACY_GRADE_KEY) {
          updates[`${allProgress_path}.correct`] = increment(1);
          updates[`${topicProgress_path}.correct`] = increment(1);
        }

        setScore(score + pointsAwarded);

        // Track answered question bank questions to avoid repeating them
        if (currentQuestion.questionId) {
          // Question is from Firestore question bank
          const currentAnsweredIds = userData?.answeredQuestionBankQuestions || [];
          if (!currentAnsweredIds.includes(currentQuestion.questionId)) {
            updates[`answeredQuestionBankQuestions`] = arrayUnion(currentQuestion.questionId);
          }
        }

        // Track mastery for question retirement. Keyed by tag when present, else a stable
        // signature hash so untagged generated questions also obey the class threshold.
        if (currentQuestion.questionTag || !currentQuestion.questionId) {
          updates[`questionMastery.${getQuestionMasteryKey(currentQuestion)}`] = increment(1);
        }
      } else {
        updates[`${gradeAllProgress_path}.incorrect`] = increment(1);
        updates[`${gradeTopicProgress_path}.incorrect`] = increment(1);

        if (selectedGrade === LEGACY_GRADE_KEY) {
          updates[`${allProgress_path}.incorrect`] = increment(1);
          updates[`${topicProgress_path}.incorrect`] = increment(1);
        }
      }

      // Always increment time
      updates[`${gradeAllProgress_path}.timeSpent`] = increment(timeTaken);
      updates[`${gradeTopicProgress_path}.timeSpent`] = increment(timeTaken);

      if (selectedGrade === LEGACY_GRADE_KEY) {
        updates[`${allProgress_path}.timeSpent`] = increment(timeTaken);
        updates[`${topicProgress_path}.timeSpent`] = increment(timeTaken);
      }
      
      // Determine feedback
      let feedbackMessage = '';
      let feedbackType = 'error';
      
      if (isCorrect) {
        const correctMessages = [
          '🎉 Perfect! All answers are correct!',
          '✨ Excellent work! Every blank is right!',
          '🌟 Outstanding! You got them all!',
          '👏 Fantastic! All correct!',
          '🎯 Bulls-eye! Perfect answers!',
        ];
        feedbackMessage = (
          <span className="flex items-center justify-center gap-2">
            {correctMessages[Math.floor(Math.random() * correctMessages.length)]} +{pointsAwarded} Coin{pointsAwarded > 1 ? 's' : ''}! <Coins className="text-yellow-500" />
          </span>
        );
        feedbackType = 'success';
      } else {
        const numCorrect = validation.results.filter(r => r).length;
        const numIncorrect = validation.results.length - numCorrect;
        feedbackMessage = `Not quite! ${numCorrect} correct, ${numIncorrect} incorrect. Try again!`;
        feedbackType = 'error';
      }
      
      setFeedback({ message: feedbackMessage, type: feedbackType });
      
      await persistQuestionAttempt(userDocRef, updates, sanitizedQuestionRecord);
      return;
    }

    // Handle regular questions (multiple-choice and numeric)
    if (userAnswer === null || !user) return;

    answerSubmissionInFlightRef.current = true;
    setIsAnswered(true);
    const timeTaken = (Date.now() - questionStartTime.current) / 1000; // in seconds
    
    // Normalize answers for numeric questions
    const normalizedUserAnswer = isNumericQuestion(currentQuestion) 
      ? normalizeNumericAnswer(userAnswer)
      : userAnswer;
    const normalizedCorrectAnswer = isNumericQuestion(currentQuestion)
      ? normalizeNumericAnswer(currentQuestion.correctAnswer)
      : currentQuestion.correctAnswer;
    
    const isCorrect = normalizedUserAnswer === normalizedCorrectAnswer;
    const today = getTodayDateString();
    const userDocRef = getUserDocRef(user.uid);
    if (!userDocRef) return;

    const updates = {};

    // Sanitize topic name for Firestore field paths
    const sanitizedTopic = sanitizeTopicName(currentTopic);

    // Update both legacy and new progress structures
    const allProgress_path = `progress.${today}.all`;
    const topicProgress_path = `progress.${today}.${sanitizedTopic}`;
    const gradeAllProgress_path = `progressByGrade.${today}.${selectedGrade}.all`;
    const gradeTopicProgress_path = `progressByGrade.${today}.${selectedGrade}.${sanitizedTopic}`;

    // Create question record for tracking with grade information
    const questionRecord = {
      id: `${Date.now()}_${currentQuestionIndex}`, // Unique ID
      timestamp: new Date().toISOString(),
      date: today,
      topic: currentTopic,
      grade: selectedGrade, // Add grade field for new questions
      question: currentQuiz[currentQuestionIndex].question,
      correctAnswer: currentQuiz[currentQuestionIndex].correctAnswer,
      userAnswer: userAnswer,
      isCorrect: isCorrect,
      timeTaken: timeTaken,
      options: currentQuiz[currentQuestionIndex].options,
      hint: currentQuiz[currentQuestionIndex].hint,
      standard: currentQuiz[currentQuestionIndex].standard,
      concept: currentQuiz[currentQuestionIndex].concept,
    };

    // Add grade-specific subtopic if available (for 4th grade questions)
    if (currentQuiz[currentQuestionIndex].subtopic) {
      questionRecord.subtopic = currentQuiz[currentQuestionIndex].subtopic;
    }

    // Sanitize questionRecord to remove undefined values
    const sanitizedQuestionRecord = sanitizeObject(questionRecord);

    // Track answered question bank questions
    if (isCorrect && currentQuestion.questionId) {
      // Question is from Firestore question bank
      const currentAnsweredIds = userData?.answeredQuestionBankQuestions || [];
      if (!currentAnsweredIds.includes(currentQuestion.questionId)) {
        updates[`answeredQuestionBankQuestions`] = arrayUnion(currentQuestion.questionId);
      }
    }

    let feedbackMessage;
    let feedbackType = "error";
    let shouldResetProgress = false;

    if (isCorrect) {
      feedbackType = "success";
      setScore(score + 1);
      feedbackMessage = (
        <span className="flex items-center justify-center gap-2">
          Correct! +1 Coin! <Coins className="text-yellow-500" />
        </span>
      );
      updates.coins = increment(1);

      // Retire generated/tagged questions after enough correct answers (the class
      // "Question Mastery Threshold"). Untagged generated questions are keyed by a stable
      // signature hash so they obey the threshold too; bank questions without a tag are
      // already tracked by id in answeredQuestionBankQuestions above.
      if (currentQuestion.questionTag || !currentQuestion.questionId) {
        updates[`questionMastery.${getQuestionMasteryKey(currentQuestion)}`] = increment(1);
      }

      // Check if all topics will be completed after this answer (grade-aware)
      const dailyGoalsForGrade =
        userData?.dailyGoalsByGrade?.[selectedGrade] ||
        userData?.dailyGoals ||
        {};
      const currentTopicsForGrade = topicNamesForGrade(selectedGrade);
      const goalForTopic =
        dailyGoalsForGrade[currentTopic] || DEFAULT_DAILY_GOAL;

      const progressForGrade =
        userData?.progressByGrade?.[today]?.[selectedGrade] ||
        userData?.progress?.[today] ||
        {};
      const sanitizedCurrentTopic = sanitizeTopicName(currentTopic);
      const currentTopicProgress = progressForGrade[sanitizedCurrentTopic] || {
        correct: 0,
        incorrect: 0,
      };
      const newCorrectCount = currentTopicProgress.correct + 1;

      // Check if this makes the current topic completed and if all other topics are already completed
      if (newCorrectCount >= goalForTopic) {
        const allTopicsWillBeCompleted = currentTopicsForGrade.every(
          (topic) => {
            if (topic === currentTopic) {
              return true; // Current topic will be completed with this answer
            }
            const sanitizedTopic = sanitizeTopicName(topic);
            const topicProgress = progressForGrade[sanitizedTopic] || {
              correct: 0,
              incorrect: 0,
            };
            const goalForOtherTopic =
              dailyGoalsForGrade[topic] || DEFAULT_DAILY_GOAL;
            return topicProgress.correct >= goalForOtherTopic;
          }
        );

        // If all topics will be completed, we need to reset
        if (allTopicsWillBeCompleted) {
          shouldResetProgress = true;
          feedbackMessage = (
            <span className="flex flex-col items-center justify-center gap-1">
              <span className="flex items-center justify-center gap-2">
                Correct! +1 Coin! <Coins className="text-yellow-500" />
              </span>
              <span className="flex items-center justify-center gap-2 font-bold text-purple-600">
                🎉 All {gradeShortLabel(selectedGrade)} Grade Topics
                Mastered! Progress Reset! <Award className="text-purple-500" />
              </span>
            </span>
          );
        }
      }
    } else {
      feedbackMessage = `Not quite. The correct answer is ${formatMathText(currentQuiz[currentQuestionIndex].correctAnswer)}.`;
    }

    // Handle progress updates based on whether we're resetting or not
    if (shouldResetProgress) {
      const currentTopicsForGrade = topicNamesForGrade(selectedGrade);

      // Reset all topic progress counters for this grade
      currentTopicsForGrade.forEach((topic) => {
        const sanitizedTopic = sanitizeTopicName(topic);

        // Update new progress structure
        updates[
          `progressByGrade.${today}.${selectedGrade}.${sanitizedTopic}.correct`
        ] = 0;
        updates[
          `progressByGrade.${today}.${selectedGrade}.${sanitizedTopic}.incorrect`
        ] = 0;
        updates[
          `progressByGrade.${today}.${selectedGrade}.${sanitizedTopic}.timeSpent`
        ] = 0;

        // Update legacy structure if selected grade is G3
        if (selectedGrade === LEGACY_GRADE_KEY) {
          updates[`progress.${today}.${sanitizedTopic}.correct`] = 0;
          updates[`progress.${today}.${sanitizedTopic}.incorrect`] = 0;
          updates[`progress.${today}.${sanitizedTopic}.timeSpent`] = 0;
        }
      });

      // Set the current topic to 1 since we just answered correctly
      updates[
        `progressByGrade.${today}.${selectedGrade}.${sanitizedTopic}.correct`
      ] = 1;
      updates[
        `progressByGrade.${today}.${selectedGrade}.${sanitizedTopic}.timeSpent`
      ] = timeTaken;

      if (selectedGrade === LEGACY_GRADE_KEY) {
        updates[`progress.${today}.${sanitizedTopic}.correct`] = 1;
        updates[`progress.${today}.${sanitizedTopic}.timeSpent`] = timeTaken;
      }

      // Update all progress (these don't get reset, they continue accumulating)
      updates[`${gradeAllProgress_path}.correct`] = increment(1);
      updates[`${gradeAllProgress_path}.timeSpent`] = increment(timeTaken);

      if (selectedGrade === LEGACY_GRADE_KEY) {
        updates[`${allProgress_path}.correct`] = increment(1);
        updates[`${allProgress_path}.timeSpent`] = increment(timeTaken);
      }
    } else {
      // Normal increments for both new and legacy structures
      if (isCorrect) {
        updates[`${gradeAllProgress_path}.correct`] = increment(1);
        updates[`${gradeTopicProgress_path}.correct`] = increment(1);

        if (selectedGrade === LEGACY_GRADE_KEY) {
          updates[`${allProgress_path}.correct`] = increment(1);
          updates[`${topicProgress_path}.correct`] = increment(1);
        }
      } else {
        updates[`${gradeAllProgress_path}.incorrect`] = increment(1);
        updates[`${gradeTopicProgress_path}.incorrect`] = increment(1);

        if (selectedGrade === LEGACY_GRADE_KEY) {
          updates[`${allProgress_path}.incorrect`] = increment(1);
          updates[`${topicProgress_path}.incorrect`] = increment(1);
        }
      }

      // Always increment time
      updates[`${gradeAllProgress_path}.timeSpent`] = increment(timeTaken);
      updates[`${gradeTopicProgress_path}.timeSpent`] = increment(timeTaken);

      if (selectedGrade === LEGACY_GRADE_KEY) {
        updates[`${allProgress_path}.timeSpent`] = increment(timeTaken);
        updates[`${topicProgress_path}.timeSpent`] = increment(timeTaken);
      }
    }

    // Calculate daily goal bonus based on selected grade
    const currentTopicsForGrade = topicNamesForGrade(selectedGrade);
    const dailyGoalsForGrade =
      userData?.dailyGoalsByGrade?.[selectedGrade] ||
      userData?.dailyGoals ||
      {};
    const totalDailyGoal = currentTopicsForGrade.reduce(
      (sum, topic) => sum + (dailyGoalsForGrade[topic] || DEFAULT_DAILY_GOAL),
      0
    );

    const progressForGrade =
      userData?.progressByGrade?.[today]?.[selectedGrade] ||
      userData?.progress?.[today] ||
      {};
    const todaysAllProgress = progressForGrade.all || {
      correct: 0,
      incorrect: 0,
    };
    const totalAnsweredToday =
      todaysAllProgress.correct + todaysAllProgress.incorrect;

    if (process.env.NODE_ENV === "development") {
      console.log(
        "Total answered today: ",
        totalAnsweredToday,
        " , out of: ",
        totalDailyGoal
      );
    }
    if (totalDailyGoal > 0 && (totalAnsweredToday + 1) % totalDailyGoal === 0) {
      if (process.env.NODE_ENV === "development") {
        console.log("🎉 Daily goal met! Awarding bonus coins!");
      }
      feedbackType = "success";
      feedbackMessage = (
        <span className="flex flex-col items-center justify-center gap-1">
          {isCorrect && (
            <span className="flex items-center justify-center gap-2">
              Correct! +1 Coin! <Coins className="text-yellow-500" />
            </span>
          )}
          <span className="flex items-center justify-center gap-2 font-bold">
            Daily Goal Met! +{DAILY_GOAL_BONUS} Bonus Coins!{" "}
            <Award className="text-orange-500" />
          </span>
        </span>
      );
      updates.coins = increment(DAILY_GOAL_BONUS);
    }

    setFeedback({ message: feedbackMessage, type: feedbackType });

    await persistQuestionAttempt(userDocRef, updates, sanitizedQuestionRecord);
  };

  const nextQuestion = () => {
    if (answerSaveStatus !== 'saved') return;

    if (currentQuestionIndex < currentQuiz.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      resetQuestionState();
      questionStartTime.current = Date.now();
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = async () => {
    if (!user) return;
    const userDocRef = getUserDocRef(user.uid);
    // Clear the paused quiz for this topic by setting it to null. Not awaited:
    // the write is queued locally and the student should see the results screen
    // immediately, not wait for server acknowledgement (which stalls on a slow
    // or flaky connection). Mirrors the fire-and-forget pattern in startNewQuiz.
    if (userDocRef) {
      updateDoc(userDocRef, {
        [`pausedQuizzes.${currentTopic}`]: null,
      }).catch((e) => console.warn('Could not clear paused quiz on finish:', e));
    }
    quizFinishedRef.current = true;
    updateDifficulty(score, currentQuiz.length);
    navigateApp(`/results/${encodeTopicForPath(currentTopic)}`);
  };

  const resetQuestionState = () => {
    pendingQuestionAttemptRef.current = null;
    answerSubmissionInFlightRef.current = false;
    setAnswerSaveStatus('idle');
    setUserAnswer(null);
    setNumericInput(''); // Clear numeric input
    setWriteInAnswer(''); // Clear write-in answer
    setFillInAnswers([]); // Clear fill-in-the-blanks answers
    setFillInResults([]); // Clear fill-in-the-blanks results
    setDrawingFeedback(null); // Clear AI drawing/write-in feedback
    setShowHint(false);
    setFeedback(null);
    setIsAnswered(false);
    setDrawingImageBase64(null); // Clear drawing
  };

  const returnToTopics = async () => {
    // Pause quiz before leaving if we have an active (unfinished) quiz
    if (currentTopic && currentQuiz?.length > 0 && !quizFinishedRef.current) {
      await pauseQuiz();
    }

    navigateApp('/');
    // Don't clear state immediately to avoid triggering QuizRoute logic during unmount
    // State will be reset when starting a new quiz or resuming
    setStoryData(null);
    setShowStoryHint(false);
    setShowStoryAnswer(false);
  };

  const resetAllProgress = async () => {
    if (!user) return;
    const userDocRef = getUserDocRef(user.uid);
    if (!userDocRef) return;

    const today = getTodayDateString();
    const updates = {};

    // Get topics for the current grade
    const currentTopics = topicNamesForGrade(selectedGrade);

    // Reset all topic progress counters for the current grade
    currentTopics.forEach((topic) => {
      const sanitizedTopic = sanitizeTopicName(topic);

      // Update new progress structure
      updates[
        `progressByGrade.${today}.${selectedGrade}.${sanitizedTopic}.correct`
      ] = 0;
      updates[
        `progressByGrade.${today}.${selectedGrade}.${sanitizedTopic}.incorrect`
      ] = 0;
      updates[
        `progressByGrade.${today}.${selectedGrade}.${sanitizedTopic}.timeSpent`
      ] = 0;

      // Update legacy structure only for G3
      if (selectedGrade === LEGACY_GRADE_KEY) {
        updates[`progress.${today}.${sanitizedTopic}.correct`] = 0;
        updates[`progress.${today}.${sanitizedTopic}.incorrect`] = 0;
        updates[`progress.${today}.${sanitizedTopic}.timeSpent`] = 0;
      }
    });

    await updateDoc(userDocRef, updates);

    setFeedback({
      message: `🎉 ${gradeShortLabel(selectedGrade)} Grade progress reset! All topics are now available for a fresh start!`,
      type: "success",
    });
    setTimeout(() => setFeedback(null), 3000);
  };

  // --- Store Logic ---
  const handlePurchasePlanetItem = async (itemId) => {
    if (!user) throw new Error('Your profile is still loading. Please try again.');
    return purchasePlanetItem(db, getUserDocRef(user.uid), itemId);
  };

  const handleSetPlanetItemActive = async (itemId, enabled) => {
    if (!user) throw new Error('Your profile is still loading. Please try again.');
    return setPlanetItemActive(db, getUserDocRef(user.uid), itemId, enabled);
  };

  const handlePurchase = async (item) => {
    if (userData.coins >= STORE_BACKGROUND_COST) {
      const userDocRef = getUserDocRef(user.uid);
      await updateDoc(userDocRef, {
        coins: increment(-STORE_BACKGROUND_COST),
        ownedBackgrounds: arrayUnion(item.id),
      });
      setPurchaseFeedback({
        type: "success",
        message: `Successfully purchased ${item.name}!`,
      });
    } else {
      setPurchaseFeedback({ type: "error", message: "Not enough coins!" });
    }
    setTimeout(() => setPurchaseFeedback(""), 3000);
  };

  const handleSetBackground = async (itemId) => {
    if (userData?.ownedBackgrounds?.includes(itemId)) {
      const userDocRef = getUserDocRef(user.uid);
      await updateDoc(userDocRef, { activeBackground: itemId });
    }
  };

  const handleSelectCharacter = async (characterId) => {
    if (!user) return;
    if (!isCharacterAvailable(characterId)) return;
    const ownedCharacters = userData?.ownedCharacters || [DEFAULT_CHARACTER_ID];
    if (!ownedCharacters.includes(characterId)) {
      setPurchaseFeedback({
        type: "error",
        message: "Buy this character before selecting it.",
      });
      setTimeout(() => setPurchaseFeedback(""), 3000);
      return;
    }
    const userDocRef = getUserDocRef(user.uid);
    if (!userDocRef) return;
    await updateDoc(userDocRef, { selectedCharacterId: characterId });
  };

  const handlePurchaseCharacter = async (character) => {
    if (!user || !character) return;
    if (!isCharacterAvailable(character.id)) return;

    const ownedCharacters = userData?.ownedCharacters || [DEFAULT_CHARACTER_ID];
    if (ownedCharacters.includes(character.id)) {
      await handleSelectCharacter(character.id);
      return;
    }

    if ((userData?.coins || 0) < CHARACTER_PRICE) {
      setPurchaseFeedback({ type: "error", message: "Not enough coins!" });
      setTimeout(() => setPurchaseFeedback(""), 3000);
      return;
    }

    const userDocRef = getUserDocRef(user.uid);
    if (!userDocRef) return;

    await updateDoc(userDocRef, {
      coins: increment(-CHARACTER_PRICE),
      ownedCharacters: arrayUnion(character.id),
      selectedCharacterId: character.id,
    });

    setPurchaseFeedback({
      type: "success",
      message: `${character.name} joined your character collection!`,
    });
    setTimeout(() => setPurchaseFeedback(""), 3000);
  };

  const handlePurchaseAccessory = async (item, characterId) => {
    if (!user || !item) return;

    const alreadyOwned = isAccessoryOwned(userData?.ownedAccessories, item);
    if (alreadyOwned) {
      await handleEquipAccessory(item, characterId);
      return;
    }

    if ((userData?.coins || 0) < item.price) {
      setPurchaseFeedback({ type: "error", message: "Not enough coins!" });
      setTimeout(() => setPurchaseFeedback(""), 3000);
      return;
    }

    const targetCharacterId =
      characterId || resolveSelectedCharacterId(userData?.selectedCharacterId);
    const userDocRef = getUserDocRef(user.uid);
    if (!userDocRef) return;

    const purchaseUpdates = {
      coins: increment(-item.price),
      ownedAccessories: arrayUnion(item.id),
      [`equippedAccessories.${targetCharacterId}.${item.category}`]: item.id,
    };
    getConflictingCategories(item.category).forEach((category) => {
      purchaseUpdates[`equippedAccessories.${targetCharacterId}.${category}`] = null;
    });
    await updateDoc(userDocRef, purchaseUpdates);

    setPurchaseFeedback({
      type: "success",
      message: `${item.name} is ready to wear!`,
    });
    setTimeout(() => setPurchaseFeedback(""), 3000);
  };

  const handlePurchaseCharacterSkill = async (requestedSkill, characterId) => {
    if (!user || !requestedSkill) return;
    const userDocRef = getUserDocRef(user.uid);
    if (!userDocRef) return;
    try {
      const result = await purchaseCharacterSkill(
        db,
        userDocRef,
        requestedSkill.id,
        characterId
      );
      setPurchaseFeedback({
        type: "success",
        message: result.alreadyOwned
          ? `${result.skill.name} is already unlocked!`
          : `${result.skill.name} unlocked for Koko!`,
      });
    } catch (error) {
      setPurchaseFeedback({
        type: "error",
        message: error?.message || "Couldn't unlock that move. Please try again.",
      });
    }
    setTimeout(() => setPurchaseFeedback(""), 3000);
  };

  const handleEquipAccessory = async (item, characterId) => {
    if (!user || !item) return;
    if (!isAccessoryOwned(userData?.ownedAccessories, item)) return;

    const targetCharacterId =
      characterId || resolveSelectedCharacterId(userData?.selectedCharacterId);
    const userDocRef = getUserDocRef(user.uid);
    if (!userDocRef) return;

    const equipUpdates = {
      [`equippedAccessories.${targetCharacterId}.${item.category}`]: item.id,
    };
    getConflictingCategories(item.category).forEach((category) => {
      equipUpdates[`equippedAccessories.${targetCharacterId}.${category}`] = null;
    });
    await updateDoc(userDocRef, equipUpdates);
  };

  const handleUnequipAccessory = async (category, characterId) => {
    if (!user || !category) return;

    const targetCharacterId =
      characterId || resolveSelectedCharacterId(userData?.selectedCharacterId);
    const userDocRef = getUserDocRef(user.uid);
    if (!userDocRef) return;

    await updateDoc(userDocRef, {
      [`equippedAccessories.${targetCharacterId}.${category}`]: null,
    });
  };

  const handleSetCharacterColor = async (regionIds, color, characterId) => {
    if (!user || !color || !Array.isArray(regionIds) || regionIds.length === 0) {
      return;
    }

    const targetCharacterId =
      characterId || resolveSelectedCharacterId(userData?.selectedCharacterId);
    const userDocRef = getUserDocRef(user.uid);
    if (!userDocRef) return;

    const updates = {};
    regionIds.forEach((regionId) => {
      updates[`characterColors.${targetCharacterId}.${regionId}`] = color;
    });
    await updateDoc(userDocRef, updates);
  };

  const handleSetCharacterLook = async (slot, styleId, characterId) => {
    if (!user || !slot || !styleId) return;

    const targetCharacterId =
      characterId || resolveSelectedCharacterId(userData?.selectedCharacterId);
    const userDocRef = getUserDocRef(user.uid);
    if (!userDocRef) return;

    await updateDoc(userDocRef, {
      [`characterLooks.${targetCharacterId}.${slot}`]: styleId,
    });
  };

  // --- Gemini API Call via Netlify Function ---
  const callGeminiAPI = async (prompt, { parseAsStory = false } = {}) => {
    setIsGenerating(true);
    setGeneratedContent("Generating story problem...");

    try {
      // Get the current user's auth token
      if (!user) {
        console.error("❌ No user found during API call");
        throw new Error("User not authenticated");
      }

      // Gate API-call diagnostics behind dev: these previously leaked
      // user.uid and full request/response bodies to every student's
      // production console on every "Create a story" click.
      const storyDebug = (...args) => {
        if (process.env.NODE_ENV !== 'production') {
          console.log(...args);
        }
      };
      storyDebug("🔐 Getting auth token for user:", user.uid);
      const token = await user.getIdToken();
      storyDebug("✅ Got auth token, making API call...");

      const requestBody = {
        prompt: prompt,
        topic: currentTopic,
        grade: selectedGrade, // Add grade parameter
      };
      storyDebug("📤 Request body:", requestBody);

      const response = await fetch("/.netlify/functions/gemini-proxy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      });

      storyDebug("📥 Response status:", response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("❌ API Error:", errorData);
        throw new Error(
          errorData.error || `API call failed with status: ${response.status}`
        );
      }

      const result = await response.json();
      storyDebug("✅ API Success! Content length:", result.content?.length);
      setGeneratedContent(result.content);

      // Parse story content if requested (avoid relying on modalTitle state timing)
      if (parseAsStory) {
        parseStoryContent(result.content);
      }
    } catch (error) {
      console.error("Gemini API error:", error);
      setGeneratedContent(`There was an error: ${error.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  // Function to parse story content and extract components
  const parseStoryContent = (content) => {
    try {
      if (process.env.NODE_ENV !== 'production') {
        console.log("🔍 Parsing story content:", content);
      }

      // Use regex to handle variations in newlines from the API
      const questionRegex = /Question:(.*?)(?=Hint:|Answer:|$)/s;
      const hintRegex = /Hint:(.*?)(?=Answer:|$)/s;
      const answerRegex = /Answer:(.*)/s;

      const questionMatch = content.match(questionRegex);
      const hintMatch = content.match(hintRegex);
      const answerMatch = content.match(answerRegex);

      const question = questionMatch ? questionMatch[1].trim() : "";
      const hint = hintMatch ? hintMatch[1].trim() : "";
      const answer = answerMatch ? answerMatch[1].trim() : "";

      // The story is whatever is before "Question:"
      const storyEndIndex = content.indexOf("Question:");
      const story =
        storyEndIndex !== -1
          ? content.substring(0, storyEndIndex).trim()
          : "Story could not be parsed.";

      if (process.env.NODE_ENV !== 'production') {
        console.log("✅ Final parsing results:", {
          story,
          question,
          hint,
          answer,
        });
      }

      setStoryData({
        story: story,
        question: question || "Question could not be parsed.",
        hint: hint || "Hint could not be parsed.",
        answer: answer || "Answer could not be parsed.",
      });

      // Reset story UI state
      setShowStoryHint(false);
      setShowStoryAnswer(false);
    } catch (error) {
      console.error("Error parsing story content:", error);
      setStoryData({
        story: "Error parsing story content",
        question: "Error parsing question",
        hint: "Error parsing hint",
        answer: "Error parsing answer",
      });
    }
  };

  const handleExplainConcept = async () => {
    const concept = currentQuiz[currentQuestionIndex].concept;

    // Registry lookup — concept equals the topic name for generated questions
    const topicContent = getTopicContent(concept);
    let ReactComponent = null;
    if (topicContent?.loadExplanationComponent) {
      // Load explanation component on demand (code-split per topic)
      ReactComponent = await topicContent.loadExplanationComponent();
    }

    if (ReactComponent) {
      // Use the new React component system
      setModalTitle(`✨ Understanding ${concept}`);
      setModalReactComponent(() => ReactComponent);
      setGeneratedContent(null);
      setIsGenerating(false);
      navigateApp(`/quiz/${encodeTopicForPath(currentTopic)}/explain`);
    } else {
      // Fall back to the legacy iframe system
      const explanationFile = conceptExplanationFiles[concept];
      
      if (explanationFile) {
        setModalTitle(`✨ Understanding ${concept}`);
        setModalReactComponent(null);
        setGeneratedContent(
          `<iframe src="${explanationFile}" style="width: 100%; height: 70vh; border: none; border-radius: 8px;" title="${concept} Explanation"></iframe>`
        );
        setIsGenerating(false);
        navigateApp(`/quiz/${encodeTopicForPath(currentTopic)}/explain`);
      } else {
        // Fallback: show modal with basic explanation
        setModalTitle(`✨ What is ${concept}?`);
        setModalReactComponent(null);
        setGeneratedContent(
          "<p>Sorry, no detailed explanation is available for this concept yet!</p>"
        );
        setIsGenerating(false);
        navigateApp(`/quiz/${encodeTopicForPath(currentTopic)}/explain`);
      }
    }
  };
  const handleCreateStoryProblem = async () => {
    // Disabled by the admin feature setting: never call the story endpoint.
    if (!aiStoryEnabled) return;
    if (storyCreatedForCurrentQuiz) {
      setFeedback({
        message: "You've already created a story problem for this quiz!",
        type: "error",
      });
      setTimeout(() => setFeedback(null), 3000);
      return;
    }

    const today = getTodayDateString();
    const todaysStories =
      userData?.dailyStories?.[today]?.[selectedGrade] || {};

    // Check if user has already created a story for this topic today for this grade
    if (todaysStories[currentTopic]) {
      const gradeLabel = gradeShortLabel(selectedGrade);
      setFeedback({
        message: `You've already created a story problem for ${currentTopic} in ${gradeLabel} grade today! Come back tomorrow for more stories.`,
        type: "error",
      });
      setTimeout(() => setFeedback(null), 3000);
      return;
    }

    const gradeLabel = gradeShortLabel(selectedGrade);
    const prompt = `Create a fun and short math story problem for a ${gradeLabel} grader based on the topic of "${currentTopic}". Make it one paragraph long.

Then, on a new line, state the question clearly, starting with "Question:".

After the question, on a new line, provide a helpful hint on how to solve it, starting with "Hint:".

At the end, on a new line, provide the answer, starting with "Answer:".

Please structure it exactly like this:
[Story paragraph]
Question: [The question]
Hint: [The hint]
Answer: [The answer]`;
    setModalTitle(`✨ A Fun Story Problem!`);
    setShowStoryHint(false);
    setShowStoryAnswer(false);
    setStoryData(null);

    navigateApp(`/results/${encodeTopicForPath(currentTopic)}/story`);

    // Pass explicit flag to avoid modalTitle timing issues
    await callGeminiAPI(prompt, { parseAsStory: true });
    setStoryCreatedForCurrentQuiz(true); // Mark that a story has been created for this quiz
  };

  // --- UI Rendering ---
  const activeBgUrl =
    userData?.activeBackground && userData.activeBackground !== "default"
      ? storeItems.find((item) => item.id === userData.activeBackground)?.url
      : DEFAULT_BACKGROUND_IMAGE;
  const isActiveBgVideo = isVideoStoreMedia(activeBgUrl);
  const portalMessagesPath = getPortalMessagesPath(userRole);

  if (!user || !userData) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600"></div>
        <p className="ml-4 text-gray-600">Warming up the Math Machine...</p>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-gray-100 font-sans relative"
      style={
        activeBgUrl && !isActiveBgVideo
          ? {
              backgroundImage: `url(${activeBgUrl})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : undefined
      }
    >
      {isActiveBgVideo ? (
        <StoreMedia
          url={activeBgUrl}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          aria-hidden="true"
        />
      ) : null}
      <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-0"></div>
      <div className="relative z-10 w-full">
        <AppHeader
          authUser={authUser}
          userData={userData}
          userRole={userRole}
          navigateApp={navigateApp}
          handleUserClick={handleUserClick}
          handleLogout={handleLogout}
          isGuest={isGuest}
          onSaveProgress={openGuestUpgrade}
          quizState={quizState}
          startTutorial={startTutorial}
          returnToTopics={returnToTopics}
          dashboardTutorial={dashboardTutorial}
          storeTutorial={storeTutorial}
          mainAppTutorial={mainAppTutorial}
        />
        <GuestSaveBanner
          key={authUser?.uid || 'none'}
          uid={authUser?.uid}
          userData={userData}
          isGuest={isGuest}
          hidden={guestUpgrade.open || quizState === APP_STATES.IN_PROGRESS}
          onSave={openGuestUpgrade}
        />
        <GuestUpgradeModal
          open={guestUpgrade.open}
          initialExistingAccount={guestUpgrade.existingAccount}
          onClose={closeGuestUpgrade}
        />
        <div className="flex justify-center p-4 pb-20">
          <div className={`w-full ${isPlanetStore ? '' : 'max-w-6xl'}`}>
            <React.Suspense fallback={<div className="flex justify-center items-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" /></div>}>
            <Routes>
              <Route path="dashboard" element={
                <Dashboard
                  userData={userData}
                  selectedGrade={selectedGrade}
                  setSelectedGrade={setSelectedGrade}
                  user={user}
                  userRole={userRole}
                  isEnrolled={isEnrolled}
                  returnToTopics={returnToTopics}
                />
              } />
              <Route path="profile" element={
                <StudentProfile
                  user={user}
                  userData={userData}
                  setUserData={setUserData}
                  selectedGrade={selectedGrade}
                  enrolledClasses={enrolledClasses}
                  selectedQuizClassIds={selectedQuizClassIds}
                  chooseQuizClass={chooseQuizClass}
                  returnToTopics={returnToTopics}
                  isGuest={isGuest}
                  onSaveProgress={openGuestUpgrade}
                />
              } />
              <Route path="store" element={
                <RewardsStore
                  storeItems={storeItems}
                  storeTheme={storeTheme}
                  setStoreTheme={setStoreTheme}
                  purchaseFeedback={purchaseFeedback}
                  userData={userData}
                  storeContainerRef={storeContainerRef}
                  handlePurchase={handlePurchase}
                  handleSetBackground={handleSetBackground}
                  handleStoreImageClick={handleStoreImageClick}
                  handleClosePopupImage={handleClosePopupImage}
                  popupImage={popupImage}
                  returnToTopics={returnToTopics}
                  handleSelectCharacter={handleSelectCharacter}
                  handlePurchaseCharacter={handlePurchaseCharacter}
                  handlePurchaseCharacterSkill={handlePurchaseCharacterSkill}
                  handlePurchaseAccessory={handlePurchaseAccessory}
                  handleEquipAccessory={handleEquipAccessory}
                  handleUnequipAccessory={handleUnequipAccessory}
                  handleSetCharacterColor={handleSetCharacterColor}
                  handleSetCharacterLook={handleSetCharacterLook}
                  handlePurchasePlanetItem={handlePurchasePlanetItem}
                  handleSetPlanetItemActive={handleSetPlanetItemActive}
                />
              } />
              <Route path="messages" element={
                portalMessagesPath ? (
                  <Navigate to={portalMessagesPath} replace />
                ) : (
                  <StudentInbox
                    user={user}
                    userData={userData}
                  />
                )
              } />
              <Route path="secret-message/*" element={
                <SecretMessageQuiz
                  key={`${user?.uid}:${selectedGrade}`}
                  userId={user?.uid}
                  openSketch={() => navigateApp('/secret-message/sketch')}
                  savedProgress={userData?.secretMessageProgress}
                  saveCompletion={saveSecretMessageCompletion}
                  initialComplexity={(() => {
                    const levels = getTopicNamesForGrade(selectedGrade)
                      .map(topic => lastAskedComplexityByTopic[topic]).filter(Number.isFinite);
                    return levels.length ? levels.reduce((sum, value) => sum + value, 0) / levels.length : 0.5;
                  })()}
                  selectedGrade={selectedGrade}
                  returnToTopics={() => navigateApp('/')}
                />
              } />
              <Route path="results/:topic/*" element={
                <QuizResults
                  score={score}
                  currentQuiz={currentQuiz}
                  userData={userData}
                  selectedGrade={selectedGrade}
                  currentTopic={currentTopic}
                  storyCreatedForCurrentQuiz={storyCreatedForCurrentQuiz}
                  feedback={feedback}
                  handleCreateStoryProblem={handleCreateStoryProblem}
                  aiStoryEnabled={aiStoryEnabled}
                  startNewQuiz={startNewQuiz}
                  navigateApp={navigateApp}
                  returnToTopics={returnToTopics}
                  resultsContainerRef={quizContainerRef}
                />
              } />
              <Route path="quiz/:topic/*" element={
                <QuizView
                  currentQuiz={currentQuiz}
                  currentQuestionIndex={currentQuestionIndex}
                  currentTopic={currentTopic}
                  userAnswer={userAnswer}
                  numericInput={numericInput}
                  feedback={feedback}
                  isAnswered={isAnswered}
                  answerSaveStatus={answerSaveStatus}
                  showHint={showHint}
                  drawingImageBase64={drawingImageBase64}
                  isValidatingDrawing={isValidatingDrawing}
                  drawingFeedback={drawingFeedback}
                  writeInAnswer={writeInAnswer}
                  fillInAnswers={fillInAnswers}
                  fillInResults={fillInResults}
                  quizContainerRef={quizContainerRef}
                  pauseQuiz={pauseQuiz}
                  navigateApp={navigateApp}
                  handleAnswer={handleAnswer}
                  checkAnswer={checkAnswer}
                  nextQuestion={nextQuestion}
                  retryQuestionAttempt={retryQuestionAttempt}
                  handleExplainConcept={handleExplainConcept}
                  handleNumericChange={handleNumericChange}
                  handleDrawingChange={handleDrawingChange}
                  handleWriteInChange={handleWriteInChange}
                  setFillInAnswers={setFillInAnswers}
                  setShowHint={setShowHint}
                  setUserAnswer={setUserAnswer}
                  formatMathText={formatMathText}
                />
              } />
              <Route path="" element={
                <TopicSelection
                  userData={userData}
                  selectedGrade={selectedGrade}
                  setSelectedGrade={setSelectedGrade}
                  setUserData={setUserData}
                  user={user}
                  gradeChangeInProgressRef={gradeChangeInProgressRef}
                  handleTopicSelection={handleTopicSelection}
                  startSecretMessageQuiz={() => navigateApp('/secret-message')}
                  feedback={feedback}
                  resetAllProgress={resetAllProgress}
                />
              } />
              <Route path="*" element={
                <TopicSelection
                  userData={userData}
                  selectedGrade={selectedGrade}
                  setSelectedGrade={setSelectedGrade}
                  setUserData={setUserData}
                  user={user}
                  gradeChangeInProgressRef={gradeChangeInProgressRef}
                  handleTopicSelection={handleTopicSelection}
                  startSecretMessageQuiz={() => navigateApp('/secret-message')}
                  feedback={feedback}
                  resetAllProgress={resetAllProgress}
                />
              } />
            </Routes>
            </React.Suspense>
          </div>
        </div>

        {/* Overlays (modals + sketch) are all route-driven */}
        <React.Suspense fallback={null}>
        <Routes>
          <Route path="resume/:topic" element={<ResumeModal userData={userData} startNewQuiz={startNewQuiz} resumePausedQuiz={resumePausedQuiz} navigateApp={navigateApp} />} />
          <Route path="quiz/:topic/explain" element={<ContentModal
                modalTitle={modalTitle}
                modalReactComponent={modalReactComponent}
                generatedContent={generatedContent}
                storyData={storyData}
                isGenerating={isGenerating}
                showStoryHint={showStoryHint}
                setShowStoryHint={setShowStoryHint}
                showStoryAnswer={showStoryAnswer}
                setShowStoryAnswer={setShowStoryAnswer}
                setModalReactComponent={setModalReactComponent}
                setGeneratedContent={setGeneratedContent}
                navigate={navigate}
              />} />
          <Route path="secret-message/sketch" element={
            <SketchOverlay
              isVisible={true}
              onClose={() => navigateApp('/secret-message')}
            />
          } />
          <Route path="quiz/:topic/sketch" element={
            <SketchOverlay
              isVisible={true}
              onClose={() => navigateApp(`/quiz/${encodeTopicForPath(currentTopic)}`)}
            />
          } />
          {aiStoryEnabled && <Route path="results/:topic/story" element={<ContentModal
                modalTitle={modalTitle}
                modalReactComponent={modalReactComponent}
                generatedContent={generatedContent}
                storyData={storyData}
                isGenerating={isGenerating}
                showStoryHint={showStoryHint}
                setShowStoryHint={setShowStoryHint}
                showStoryAnswer={showStoryAnswer}
                setShowStoryAnswer={setShowStoryAnswer}
                setModalReactComponent={setModalReactComponent}
                setGeneratedContent={setGeneratedContent}
                navigate={navigate}
              />} />}
        </Routes>
        </React.Suspense>
        <TutorialOverlay />

        {/* Sticky bottom ad — hidden during active quizzes to avoid accidental clicks */}
        {!location.pathname.includes('/quiz/') && (
          <div className="fixed bottom-0 left-0 right-0 z-20 bg-white border-t border-gray-200">
            <AdBanner adSlot="YOUR_AD_SLOT_ID" format="horizontal" />
          </div>
        )}
      </div>
    </div>
  );
};

const App = () => {
  return (
    <TutorialProvider>
      <MainAppContent />
    </TutorialProvider>
  );
};

export default App;
