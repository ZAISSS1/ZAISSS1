import React from 'react';
import { CheckCircle2, XCircle, ArrowRight, AlertTriangle, ArrowUp, Smile, RotateCcw, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { Question } from '../types';
import { normalizeAnswer } from '../utils/parser';
import { saveHistory, getQuestionStat, toggleHard, toggleEasy, toggleBrainless, getHistory } from '../utils/storage';

interface QuizListProps {
  questions: Question[];
  onFinish: (score: number, wrongAnswers: Question[]) => void;
  onExit: () => void;
  onResetAll?: () => void;
}

const QuestionCard = React.memo(({
  q,
  index,
  userAnswer,
  isBatchMode,
  isSelected,
  isEasy,
  isHard,
  isBrainless,
  stat,
  onAnswer,
  onToggleSelection,
  onToggleEasy,
  onToggleHard,
  onToggleBrainless
}: any) => {
  const isAnswered = !!userAnswer;
  const isCorrect = isAnswered && normalizeAnswer(userAnswer) === normalizeAnswer(q.answer);

  const formatQuestion = (text: string) => {
    let formatted = text.replace(/\n/g, '');
    formatted = formatted.replace(/([（(]1[）)])/g, '\n\n$1');
    formatted = formatted.replace(/([（(][234][）)])/g, '\n$1');
    return formatted;
  };

  const correct = stat?.correct || 0;
  const incorrect = stat?.incorrect || 0;
  const total = correct + incorrect;
  const rate = total > 0 ? Math.round((correct / total) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.05, 1) }}
      onClick={() => isBatchMode && onToggleSelection(index)}
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 300px' }}
      className={`bg-white rounded-2xl shadow-sm border p-6 contain-layout ${
        isBatchMode ? 'cursor-pointer hover:border-blue-300 transition-colors' : ''
      } ${
        isSelected ? 'ring-2 ring-blue-500 border-transparent' : ''
      } ${
        !isBatchMode && isAnswered 
          ? isCorrect ? 'border-green-200 bg-green-50/30' : 'border-red-200 bg-red-50/30'
          : 'border-gray-100'
      }`}
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-2">
          {isBatchMode && (
            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mr-2 ${isSelected ? 'bg-blue-500 border-blue-500' : 'border-gray-300'}`}>
                {isSelected && <CheckCircle2 className="w-4 h-4 text-white" />}
            </div>
          )}
          <span className="text-gray-400 font-bold text-lg">#{index + 1}</span>
          <span className="inline-block px-2 py-1 rounded-md bg-blue-100 text-blue-700 text-xs font-semibold">
            {(q as any).bank || '題目'}{q.category ? ` (分類 ${q.category})` : ''}
          </span>
        </div>
        {!isBatchMode && (
            <div className="flex gap-2">
                <button 
                    onClick={(e) => { e.stopPropagation(); onToggleEasy(index); }}
                    className={`p-2 rounded-full transition-colors ${isEasy ? 'text-green-500 bg-green-50' : 'text-gray-300 hover:bg-gray-50'}`}
                    title="標記為簡單 (不再出現)"
                >
                    <Smile className={`w-5 h-5 ${isEasy ? 'fill-current' : ''}`} />
                </button>
                <button 
                    onClick={(e) => { e.stopPropagation(); onToggleHard(index); }}
                    className={`p-2 rounded-full transition-colors ${isHard ? 'text-purple-500 bg-purple-50' : 'text-gray-300 hover:bg-gray-50'}`}
                    title="加入常錯題庫"
                >
                    <AlertTriangle className={`w-5 h-5 ${isHard ? 'fill-current' : ''}`} />
                </button>
                <button 
                    onClick={(e) => { e.stopPropagation(); onToggleBrainless(index); }}
                    className={`p-2 rounded-full transition-colors ${isBrainless ? 'text-orange-500 bg-orange-50' : 'text-gray-300 hover:bg-gray-50'}`}
                    title="標記為無腦 (從簡單題庫移除)"
                >
                    <Zap className={`w-5 h-5 ${isBrainless ? 'fill-current' : ''}`} />
                </button>
            </div>
        )}
      </div>

      {q.imageUrl && !q.signData && !q.description && (
        <div className="mb-4">
          <img 
            src={q.imageUrl} 
            alt="題目圖片" 
            className="max-w-full h-auto rounded-lg border border-gray-200 max-h-64 object-contain"
          />
        </div>
      )}

      <h3 className="text-lg font-bold text-gray-900 mb-2 leading-relaxed whitespace-pre-wrap">
        {formatQuestion(q.question)}
      </h3>

      <div className="mb-6 text-xs text-gray-400 flex gap-3">
        <span>作答次數: {total}</span>
        <span>正確率: {rate}%</span>
        <span>(對 {correct} / 錯 {incorrect})</span>
      </div>

      {q.type === 'true-false' ? (
        <div className="grid grid-cols-2 gap-4">
          {['O', 'X'].map((opt) => {
            const isOptSelected = userAnswer === opt;
            const isRightAnswer = normalizeAnswer(q.answer) === opt;
            
            let btnClass = "p-4 rounded-xl border-2 text-xl font-bold transition-all flex items-center justify-center gap-2 ";
            
            if (isAnswered) {
                if (isRightAnswer) btnClass += "bg-green-100 border-green-500 text-green-700";
                else if (isOptSelected) btnClass += "bg-red-100 border-red-500 text-red-700";
                else btnClass += "bg-gray-50 border-gray-200 text-gray-400 opacity-50";
            } else {
                btnClass += "bg-white border-gray-200 hover:border-blue-500 hover:bg-blue-50 text-gray-700 cursor-pointer";
            }

            return (
              <button
                key={opt}
                onClick={() => onAnswer(index, opt)}
                disabled={isAnswered}
                className={btnClass}
              >
                {opt === 'O' ? '○' : 'X'}
              </button>
            );
          })}
        </div>
      ) : (
        <div className={`grid ${q.question.includes('(4)') || q.question.includes('（4）') ? 'grid-cols-4' : 'grid-cols-3'} gap-3`}>
          {(q.question.includes('(4)') || q.question.includes('（4）') ? ['1', '2', '3', '4'] : ['1', '2', '3']).map((opt) => {
            const isOptSelected = userAnswer === opt;
            const isRightAnswer = normalizeAnswer(q.answer) === opt;
            
            let btnClass = "p-3 rounded-xl border-2 text-lg font-bold transition-all flex items-center justify-center ";
            
            if (isAnswered) {
                if (isRightAnswer) btnClass += "bg-green-100 border-green-500 text-green-700";
                else if (isOptSelected) btnClass += "bg-red-100 border-red-500 text-red-700";
                else btnClass += "bg-gray-50 border-gray-200 text-gray-400 opacity-50";
            } else {
                btnClass += "bg-white border-gray-200 hover:border-blue-500 hover:bg-blue-50 text-gray-700 cursor-pointer";
            }

            return (
              <button
                key={opt}
                onClick={() => onAnswer(index, opt)}
                disabled={isAnswered}
                className={btnClass}
              >
                {opt}
                {isAnswered && isRightAnswer && <CheckCircle2 className="w-4 h-4 ml-1" />}
                {isAnswered && isOptSelected && !isRightAnswer && <XCircle className="w-4 h-4 ml-1" />}
              </button>
            );
          })}
        </div>
      )}
      
      {isAnswered && normalizeAnswer(userAnswer) !== normalizeAnswer(q.answer) && (
          <div className="mt-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm font-bold flex flex-col gap-1">
              <span>正確答案：{q.answer}</span>
          </div>
      )}
    </motion.div>
  );
});

export default function QuizList({ questions, onFinish, onExit, onResetAll }: QuizListProps) {
  const [userAnswers, setUserAnswers] = React.useState<Record<number, string>>({});
  const [hards, setHards] = React.useState<Record<number, boolean>>({});
  const [easies, setEasies] = React.useState<Record<number, boolean>>({});
  const [brainlesses, setBrainlesses] = React.useState<Record<number, boolean>>({});
  const [showScrollTop, setShowScrollTop] = React.useState(false);
  const [showResetConfirm, setShowResetConfirm] = React.useState(false);
  const [isBatchMode, setIsBatchMode] = React.useState(false);
  const [selectedQuestions, setSelectedQuestions] = React.useState<Set<number>>(new Set());
  
  const initialHistory = React.useMemo(() => getHistory(), [questions]);

  React.useEffect(() => {
    // Initialize stats
    const newHards: Record<number, boolean> = {};
    const newEasies: Record<number, boolean> = {};
    const newBrainlesses: Record<number, boolean> = {};
    questions.forEach((q, index) => {
      const stat = initialHistory[q.id];
      if (stat?.isHard) newHards[index] = true;
      if (stat?.isEasy) newEasies[index] = true;
      if (stat?.isBrainless) newBrainlesses[index] = true;
    });
    setHards(newHards);
    setEasies(newEasies);
    setBrainlesses(newBrainlesses);

    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 300);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [questions]);

  const handleAnswer = React.useCallback((index: number, answer: string) => {
    setUserAnswers(prev => {
      if (prev[index]) return prev;
      const question = questions[index];
      const isCorrect = normalizeAnswer(answer) === normalizeAnswer(question.answer);
      saveHistory(question.id, isCorrect);
      return { ...prev, [index]: answer };
    });
  }, [questions]);

  const handleHard = React.useCallback((index: number) => {
    const question = questions[index];
    const newState = toggleHard(question.id);
    setHards(prev => ({ ...prev, [index]: newState }));
  }, [questions]);

  const handleEasy = React.useCallback((index: number) => {
    const question = questions[index];
    const newState = toggleEasy(question.id);
    setEasies(prev => ({ ...prev, [index]: newState }));
  }, [questions]);

  const handleBrainless = React.useCallback((index: number) => {
    const question = questions[index];
    const newState = toggleBrainless(question.id);
    setBrainlesses(prev => ({ ...prev, [index]: newState }));
  }, [questions]);

  const toggleSelection = React.useCallback((index: number) => {
    setSelectedQuestions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  }, []);

  const handleBatchAction = (action: 'brainless' | 'easy' | 'hard' | 'clear') => {
    const newHards = { ...hards };
    const newEasies = { ...easies };
    const newBrainlesses = { ...brainlesses };

    selectedQuestions.forEach(index => {
      const question = questions[index];
      const stat = getQuestionStat(question.id) || {};
      
      let targetHard = stat.isHard || false;
      let targetEasy = stat.isEasy || false;
      let targetBrainless = stat.isBrainless || false;

      if (action === 'brainless') {
          targetBrainless = true;
          targetEasy = false;
          targetHard = false;
      } else if (action === 'easy') {
          targetEasy = true;
          targetBrainless = false;
          targetHard = false;
      } else if (action === 'hard') {
          targetHard = true;
          targetEasy = false;
          targetBrainless = false;
      } else if (action === 'clear') {
          targetHard = false;
          targetEasy = false;
          targetBrainless = false;
      }

      if (targetHard !== (stat.isHard || false)) { toggleHard(question.id); newHards[index] = targetHard; }
      if (targetEasy !== (stat.isEasy || false)) { toggleEasy(question.id); newEasies[index] = targetEasy; }
      if (targetBrainless !== (stat.isBrainless || false)) { toggleBrainless(question.id); newBrainlesses[index] = targetBrainless; }
    });

    setHards(newHards);
    setEasies(newEasies);
    setBrainlesses(newBrainlesses);
    setIsBatchMode(false);
    setSelectedQuestions(new Set());
  };

  const handleFinish = () => {
    let score = 0;
    const wrongAnswers: Question[] = [];

    questions.forEach((q, index) => {
      const answer = userAnswers[index];
      if (answer) {
        const isCorrect = normalizeAnswer(answer) === normalizeAnswer(q.answer);
        if (isCorrect) {
          score++;
        } else {
          wrongAnswers.push(q);
        }
      } else {
        // Unanswered counts as wrong? Or just ignored? Usually counts as wrong in final score.
        wrongAnswers.push(q);
      }
    });

    onFinish(score, wrongAnswers);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const formatQuestion = (text: string) => {
    let formatted = text.replace(/\n/g, '');
    formatted = formatted.replace(/([（(]1[）)])/g, '\n\n$1');
    formatted = formatted.replace(/([（(][234][）)])/g, '\n$1');
    return formatted;
  };

  const correctCount = React.useMemo(() => {
    return Object.keys(userAnswers).filter(idx => normalizeAnswer(userAnswers[Number(idx)]) === normalizeAnswer(questions[Number(idx)].answer)).length;
  }, [userAnswers, questions]);

  const incorrectCount = React.useMemo(() => {
    return Object.keys(userAnswers).filter(idx => normalizeAnswer(userAnswers[Number(idx)]) !== normalizeAnswer(questions[Number(idx)].answer)).length;
  }, [userAnswers, questions]);

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-6 min-h-screen pb-24">
      <div className="flex flex-col md:flex-row justify-between items-center gap-3 md:gap-0 mb-8 sticky top-0 bg-gray-50/95 backdrop-blur py-4 z-10 border-b border-gray-200">
        <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-start">
            <button onClick={onExit} className="text-gray-500 hover:text-gray-700 font-medium">
            退出
            </button>
            <button 
                onClick={() => {
                    setIsBatchMode(!isBatchMode);
                    if (isBatchMode) setSelectedQuestions(new Set());
                }}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${isBatchMode ? 'bg-blue-100 text-blue-700' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'}`}
            >
                {isBatchMode ? '取消批量' : '批量管理'}
            </button>
            {isBatchMode && (
                <button 
                    onClick={() => {
                        if (selectedQuestions.size === questions.length) {
                            setSelectedQuestions(new Set());
                        } else {
                            setSelectedQuestions(new Set(questions.map((_, i) => i)));
                        }
                    }}
                    className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-sm font-medium transition-colors"
                >
                    {selectedQuestions.size === questions.length ? '取消全選' : '全選'}
                </button>
            )}
            {onResetAll && !isBatchMode && (
                <button 
                    onClick={() => setShowResetConfirm(true)}
                    className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-sm font-medium transition-colors flex items-center gap-1"
                >
                    <RotateCcw className="w-3 h-3" />
                    重置所有題目
                </button>
            )}
        </div>
        <div className="flex w-full md:w-auto justify-between md:justify-end items-center gap-4">
            <div className="text-base md:text-lg font-bold text-gray-800">
            測驗模式 (共 {questions.length} 題)
            </div>
            <div className="text-sm font-medium text-blue-600">
            已作答: {Object.keys(userAnswers).length} / {questions.length}
            </div>
        </div>
      </div>

      <div className="space-y-8">
        {questions.map((q, index) => (
          <QuestionCard
            key={q.id}
            q={q}
            index={index}
            userAnswer={userAnswers[index]}
            isBatchMode={isBatchMode}
            isSelected={selectedQuestions.has(index)}
            isEasy={easies[index]}
            isHard={hards[index]}
            isBrainless={brainlesses[index]}
            stat={initialHistory[q.id]}
            onAnswer={handleAnswer}
            onToggleSelection={toggleSelection}
            onToggleEasy={handleEasy}
            onToggleHard={handleHard}
            onToggleBrainless={handleBrainless}
          />
        ))}
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200 shadow-lg z-20">
        <div className="max-w-3xl mx-auto flex gap-4">
            <div className="flex-1 flex items-center gap-4 text-sm font-medium text-gray-600">
                <div className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    答對: {correctCount}
                </div>
                <div className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    答錯: {incorrectCount}
                </div>
            </div>
            <button
                onClick={handleFinish}
                className="px-8 py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition-colors shadow-lg"
            >
                交卷 / 查看結果
            </button>
        </div>
      </div>

      {isBatchMode && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] z-40">
            <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-4">
                <div className="text-sm font-bold text-gray-700">
                    已選擇 {selectedQuestions.size} 題
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => handleBatchAction('brainless')}
                        disabled={selectedQuestions.size === 0}
                        className="px-4 py-2 bg-orange-100 text-orange-700 rounded-lg font-bold hover:bg-orange-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                    >
                        <Zap className="w-4 h-4" />
                        標記無腦
                    </button>
                    <button
                        onClick={() => handleBatchAction('easy')}
                        disabled={selectedQuestions.size === 0}
                        className="px-4 py-2 bg-green-100 text-green-700 rounded-lg font-bold hover:bg-green-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                    >
                        <Smile className="w-4 h-4" />
                        標記簡單
                    </button>
                    <button
                        onClick={() => handleBatchAction('hard')}
                        disabled={selectedQuestions.size === 0}
                        className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg font-bold hover:bg-purple-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                    >
                        <AlertTriangle className="w-4 h-4" />
                        標記常錯
                    </button>
                    <button
                        onClick={() => handleBatchAction('clear')}
                        disabled={selectedQuestions.size === 0}
                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-bold hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        清除標記
                    </button>
                </div>
            </div>
        </div>
      )}

      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-24 right-6 p-3 bg-white text-gray-600 rounded-full shadow-lg border border-gray-100 hover:bg-gray-50 transition-all z-30"
        >
          <ArrowUp className="w-6 h-6" />
        </button>
      )}

      {showResetConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl">
                <h3 className="text-xl font-bold mb-4 text-center">確認重置？</h3>
                <p className="text-gray-600 mb-6 text-center">
                    這將會清除此題庫所有題目的「簡單」標記，讓所有題目重新出現。<br/>
                    (不會清除答題記錄與常錯標記)
                </p>
                <div className="flex gap-3">
                    <button 
                        onClick={() => setShowResetConfirm(false)}
                        className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-bold transition-colors"
                    >
                        取消
                    </button>
                    <button 
                        onClick={() => {
                            if (onResetAll) onResetAll();
                            setShowResetConfirm(false);
                        }}
                        className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold transition-colors"
                    >
                        確認重置
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}
