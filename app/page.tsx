'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Brain,
  Clock,
  Trophy,
  Flame,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Award,
  BarChart3,
  BookOpen,
  Play,
  Trash2,
} from 'lucide-react';
import {
  CATEGORIES,
  CategoryId,
  Difficulty,
  QUESTIONS,
  QuizQuestion,
} from '@/data/questions';

type ScreenState = 'setup' | 'playing' | 'results';

interface AnswerRecord {
  question: QuizQuestion;
  selectedIndex: number | null; // null if timed out
  isCorrect: boolean;
  timeSpent: number;
}

interface LeaderboardEntry {
  id: string;
  playerName: string;
  categoryTitle: string;
  difficulty: Difficulty;
  score: number;
  total: number;
  accuracy: number;
  date: string;
}

const TIME_PER_QUESTION: Record<Difficulty, number> = {
  Easy: 25,
  Medium: 20,
  Hard: 15,
};

const STORAGE_KEY = 'quizpulse_leaderboard_v1';

export default function InteractiveQuizApp() {
  const [screen, setScreen] = useState<ScreenState>('setup');
  const [playerName, setPlayerName] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('web-dev');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('Easy');

  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [timeLeft, setTimeLeft] = useState(25);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setLeaderboard(JSON.parse(saved));
      }
    } catch {
      // Ignore storage read issues
    }
  }, []);

  const saveScore = useCallback((entry: LeaderboardEntry) => {
    setLeaderboard((prev) => {
      const updated = [entry, ...prev]
        .sort((a, b) => b.accuracy - a.accuracy || b.score - a.score)
        .slice(0, 6);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage write issues
      }
      return updated;
    });
  }, []);

  const clearLeaderboard = () => {
    setLeaderboard([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const currentQuestion = quizQuestions[currentIndex];
  const maxTime = TIME_PER_QUESTION[selectedDifficulty];

  const handleAnswerSubmit = useCallback(
    (optionIndex: number | null) => {
      if (isAnswered || !currentQuestion) return;

      const isCorrect =
        optionIndex !== null && optionIndex === currentQuestion.correctIndex;
      const timeSpent = Math.max(1, maxTime - timeLeft);

      setSelectedOption(optionIndex);
      setIsAnswered(true);

      if (isCorrect) {
        setStreak((prev) => {
          const next = prev + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
      } else {
        setStreak(0);
      }

      setRecords((prev) => [
        ...prev,
        {
          question: currentQuestion,
          selectedIndex: optionIndex,
          isCorrect,
          timeSpent,
        },
      ]);
    },
    [currentQuestion, isAnswered, maxTime, timeLeft]
  );

  // Per-question countdown timer
  useEffect(() => {
    if (screen !== 'playing' || isAnswered) return;

    if (timeLeft <= 0) {
      handleAnswerSubmit(null);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [screen, isAnswered, timeLeft, handleAnswerSubmit]);

  const startQuiz = () => {
    const filtered = QUESTIONS.filter(
      (q) =>
        q.category === selectedCategory && q.difficulty === selectedDifficulty
    );
    const shuffled = [...filtered].sort(() => Math.random() - 0.5);

    setQuizQuestions(shuffled);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setTimeLeft(TIME_PER_QUESTION[selectedDifficulty]);
    setStreak(0);
    setBestStreak(0);
    setRecords([]);
    setScreen('playing');
  };

  const handleNext = () => {
    if (currentIndex + 1 < quizQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setTimeLeft(TIME_PER_QUESTION[selectedDifficulty]);
    } else {
      const correctCount = records.filter((r) => r.isCorrect).length;
      const total = quizQuestions.length;
      const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
      const categoryObj = CATEGORIES.find((c) => c.id === selectedCategory);

      saveScore({
        id: `${Date.now()}`,
        playerName: playerName.trim() || 'Guest Player',
        categoryTitle: categoryObj?.title || 'Tech Quiz',
        difficulty: selectedDifficulty,
        score: correctCount,
        total,
        accuracy,
        date: new Date().toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
        }),
      });

      setScreen('results');
    }
  };

  const scoreCount = useMemo(
    () => records.filter((r) => r.isCorrect).length,
    [records]
  );

  const accuracyPercent = useMemo(() => {
    if (quizQuestions.length === 0) return 0;
    return Math.round((scoreCount / quizQuestions.length) * 100);
  }, [scoreCount, quizQuestions.length]);

  const totalTimeTaken = useMemo(
    () => records.reduce((acc, r) => acc + r.timeSpent, 0),
    [records]
  );

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-slate-50 via-white to-indigo-50/40">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setScreen('setup')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-slate-900">
                Quiz<span className="text-indigo-600">Pulse</span>
              </span>
              <span className="hidden sm:inline-block ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100">
                Interactive Assessment
              </span>
            </div>
          </button>

          <div className="flex items-center gap-3">
            {screen === 'playing' && (
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  {streak} Streak
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Trophy className="w-3.5 h-3.5 text-emerald-600" />
                  {scoreCount}/{quizQuestions.length}
                </span>
              </div>
            )}
            {screen !== 'setup' && (
              <button
                type="button"
                onClick={() => setScreen('setup')}
                className="text-xs sm:text-sm font-medium text-slate-600 hover:text-indigo-600 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              >
                Change Topic
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* SETUP SCREEN */}
        {screen === 'setup' && (
          <div className="space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Timed Technical & CS Quizzes
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                Sharpen Your Tech Skills, One Question at a Time
              </h1>
              <p className="text-sm sm:text-base text-slate-600">
                Choose a domain, select your difficulty level, beat the countdown clock, and review detailed explanations.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* Left 2 Columns: Configuration Card */}
              <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
                {/* Player Name */}
                <div>
                  <label
                    htmlFor="playerName"
                    className="block text-sm font-semibold text-slate-800 mb-2"
                  >
                    Your Name (for Leaderboard)
                  </label>
                  <input
                    id="playerName"
                    type="text"
                    maxLength={28}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Enter your name (e.g., Priyadharsini)"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/60 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition"
                  />
                </div>

                {/* Category Selection */}
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-3">
                    1. Select Quiz Topic
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {CATEGORIES.map((cat) => {
                      const active = selectedCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCategory(cat.id)}
                          className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                            active
                              ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/15'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-bold text-sm text-slate-900">
                              {cat.title}
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                active
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {cat.badge}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {cat.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Difficulty Selection */}
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-3">
                    2. Choose Difficulty & Timer Pace
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((diff) => {
                      const active = selectedDifficulty === diff;
                      return (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => setSelectedDifficulty(diff)}
                          className={`p-3.5 rounded-2xl border text-center transition cursor-pointer ${
                            active
                              ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <div className="font-bold text-sm">{diff}</div>
                          <div
                            className={`text-xs mt-0.5 flex items-center justify-center gap-1 ${
                              active ? 'text-indigo-100' : 'text-slate-500'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            {TIME_PER_QUESTION[diff]}s / Q
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startQuiz}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3.5 px-6 text-sm sm:text-base shadow-sm transition cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start 5-Question Quiz
                </button>
              </div>

              {/* Right Column: Local Leaderboard */}
              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <h2 className="font-bold text-base text-slate-900">
                      Top Scores
                    </h2>
                  </div>
                  {leaderboard.length > 0 && (
                    <button
                      type="button"
                      onClick={clearLeaderboard}
                      title="Clear saved scores"
                      className="text-xs text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {leaderboard.length === 0 ? (
                  <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-5 text-center space-y-1.5">
                    <p className="text-xs font-semibold text-slate-700">
                      No attempts recorded yet
                    </p>
                    <p className="text-xs text-slate-500">
                      Complete a quiz to save your accuracy and rank on this board!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {leaderboard.map((item, idx) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-100"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-indigo-600">
                              #{idx + 1}
                            </span>
                            <span className="text-sm font-semibold text-slate-900 truncate">
                              {item.playerName}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">
                            {item.categoryTitle} • {item.difficulty} • {item.date}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="inline-block text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                            {item.accuracy}%
                          </span>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {item.score}/{item.total}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* PLAYING SCREEN */}
        {screen === 'playing' && currentQuestion && (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Progress & Countdown Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between text-xs sm:text-sm font-semibold">
                <span className="text-slate-600">
                  Question{' '}
                  <span className="text-slate-900 font-bold">
                    {currentIndex + 1}
                  </span>{' '}
                  of {quizQuestions.length}
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-bold ${
                    timeLeft <= 5
                      ? 'bg-red-100 text-red-700 animate-pulse'
                      : 'bg-indigo-50 text-indigo-700'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {timeLeft}s left
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                  style={{
                    width: `${((currentIndex + 1) / quizQuestions.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Question Card */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-2">
                <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600">
                  {selectedDifficulty} •{' '}
                  {CATEGORIES.find((c) => c.id === selectedCategory)?.title}
                </span>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                  {currentQuestion.question}
                </h2>
              </div>

              {/* Options */}
              <div className="space-y-3">
                {currentQuestion.options.map((option, idx) => {
                  const isCorrectOption = idx === currentQuestion.correctIndex;
                  const isChosenOption = idx === selectedOption;

                  let style =
                    'border-slate-200 bg-white hover:border-indigo-400 hover:bg-indigo-50/40 text-slate-800';

                  if (isAnswered) {
                    if (isCorrectOption) {
                      style =
                        'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                    } else if (isChosenOption) {
                      style =
                        'border-red-500 bg-red-50 text-red-950 font-medium';
                    } else {
                      style =
                        'border-slate-200 bg-slate-50/60 text-slate-400 opacity-75';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleAnswerSubmit(idx)}
                      className={`w-full flex items-center justify-between gap-3 p-4 rounded-2xl border text-left text-sm sm:text-base transition ${
                        isAnswered ? 'cursor-default' : 'cursor-pointer'
                      } ${style}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                            isAnswered && isCorrectOption
                              ? 'bg-emerald-600 text-white'
                              : isAnswered && isChosenOption
                              ? 'bg-red-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="break-words">{option}</span>
                      </div>

                      {isAnswered && isCorrectOption && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      )}
                      {isAnswered && isChosenOption && !isCorrectOption && (
                        <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Instant Explanation + Next CTA */}
              {isAnswered && (
                <div className="pt-2 space-y-4">
                  <div
                    className={`rounded-2xl p-4 border text-sm ${
                      selectedOption === currentQuestion.correctIndex
                        ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                        : 'bg-amber-50/80 border-amber-200 text-amber-950'
                    }`}
                  >
                    <p className="font-bold mb-1 flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4" />
                      {selectedOption === null
                        ? "Time's Up! Explanation:"
                        : selectedOption === currentQuestion.correctIndex
                        ? 'Correct! Why it works:'
                        : 'Not quite — Key Takeaway:'}
                    </p>
                    <p className="leading-relaxed text-xs sm:text-sm">
                      {currentQuestion.explanation}
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-3 text-sm shadow-sm transition cursor-pointer"
                    >
                      {currentIndex + 1 < quizQuestions.length
                        ? 'Next Question'
                        : 'View Final Results'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* RESULTS & REVIEW SCREEN */}
        {screen === 'results' && (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Summary Card */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm text-center space-y-6">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Award className="w-9 h-9" />
              </div>

              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {accuracyPercent >= 80
                    ? `Outstanding Work, ${playerName.trim() || 'Player'}!`
                    : accuracyPercent >= 60
                    ? `Solid Effort, ${playerName.trim() || 'Player'}!`
                    : `Good Practice Run, ${playerName.trim() || 'Player'}!`}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {CATEGORIES.find((c) => c.id === selectedCategory)?.title} •{' '}
                  {selectedDifficulty} Difficulty
                </p>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-xs font-medium text-slate-500">Score</p>
                  <p className="text-xl font-extrabold text-slate-900 mt-0.5">
                    {scoreCount}/{quizQuestions.length}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                  <p className="text-xs font-medium text-emerald-700">Accuracy</p>
                  <p className="text-xl font-extrabold text-emerald-700 mt-0.5">
                    {accuracyPercent}%
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-100">
                  <p className="text-xs font-medium text-amber-700">Best Streak</p>
                  <p className="text-xl font-extrabold text-amber-700 mt-0.5">
                    {bestStreak}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100">
                  <p className="text-xs font-medium text-indigo-700">Total Time</p>
                  <p className="text-xl font-extrabold text-indigo-700 mt-0.5">
                    {totalTimeTaken}s
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={startQuiz}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-3 text-sm shadow-sm transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Retry Same Topic
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('setup')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold px-5 py-3 text-sm transition cursor-pointer"
                >
                  <BarChart3 className="w-4 h-4" />
                  New Topic & Leaderboard
                </button>
              </div>
            </div>

            {/* Question-by-Question Review */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
              <h3 className="font-bold text-lg text-slate-900">
                Answer Review & Explanations
              </h3>

              <div className="space-y-4">
                {records.map((rec, idx) => (
                  <div
                    key={rec.question.id}
                    className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-bold text-slate-900">
                        {idx + 1}. {rec.question.question}
                      </p>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                          rec.isCorrect
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {rec.isCorrect
                          ? 'Correct'
                          : rec.selectedIndex === null
                          ? 'Timed Out'
                          : 'Incorrect'}
                      </span>
                    </div>

                    <div className="text-xs space-y-1">
                      <p className="text-slate-600">
                        <span className="font-semibold">Your Answer:</span>{' '}
                        {rec.selectedIndex !== null
                          ? rec.question.options[rec.selectedIndex]
                          : 'No answer selected'}
                      </p>
                      {!rec.isCorrect && (
                        <p className="text-emerald-700 font-semibold">
                          Correct Answer:{' '}
                          {rec.question.options[rec.question.correctIndex]}
                        </p>
                      )}
                      <p className="text-slate-500 pt-1">
                        {rec.question.explanation}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}