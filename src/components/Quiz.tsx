import React from 'react';
import { CheckCircle2, XCircle, ArrowRight, AlertTriangle, Smile, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Question } from '../types';
import { normalizeAnswer } from '../utils/parser';
import { saveHistory, getQuestionStat, toggleHard, toggleEasy, toggleBrainless } from '../utils/storage';

interface QuizProps {
  questions: Question[];
  onFinish: (score: number, wrongAnswers: Question[]) => void;
  onExit: () => void;
}

export default function Quiz({ questions, onFinish, onExit }: QuizProps) {
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [score, setScore] = React.useState(0);
  const [showFeedback, setShowFeedback] = React.useState(false);
  const [selectedAnswer, setSelectedAnswer] = React.useState<string | null>(null);
  const [wrongAnswers, setWrongAnswers] = React.useState<Question[]>([]);
  const [isHard, setIsHard] = React.useState(false);
  const [isEasy, setIsEasy] = React.useState(false);
  const [isBrainless, setIsBrainless] = React.useState(false);
  const [userAnswers, setUserAnswers] = React.useState<Record<number, string>>({});
  const [pendingAnswer, setPendingAnswer] = React.useState<string | null>(null);
  const pendingAnswerRef = React.useRef(pendingAnswer);

  React.useEffect(() => {
    pendingAnswerRef.current = pendingAnswer;
  }, [pendingAnswer]);

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;

  React.useEffect(() => {
    setPendingAnswer(null);
    const stat = getQuestionStat(currentQuestion.id);
    setIsHard(stat?.isHard || false);
    setIsEasy(stat?.isEasy || false);
    setIsBrainless(stat?.isBrainless || false);
  }, [currentQuestion]);

  const handleHard = () => {
    const newState = toggleHard(currentQuestion.id);
    setIsHard(newState);
  };

  const handleEasy = () => {
    const newState = toggleEasy(currentQuestion.id);
    setIsEasy(newState);
  };

  const handleBrainless = () => {
    const newState = toggleBrainless(currentQuestion.id);
    setIsBrainless(newState);
  };

  const handleAnswer = (answer: string) => {
    if (showFeedback) return;
    
    setSelectedAnswer(answer);
    setShowFeedback(true);
    setUserAnswers(prev => ({...prev, [currentIndex]: answer}));

    const isCorrect = normalizeAnswer(answer) === normalizeAnswer(currentQuestion.answer);
    if (isCorrect) {
      setScore(s => s + 1);
    } else {
      setWrongAnswers(prev => [...prev, currentQuestion]);
    }
    
    // Save statistics
    saveHistory(currentQuestion.id, isCorrect);
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      const newIndex = currentIndex - 1;
      setCurrentIndex(newIndex);
      
      const prevAnswer = userAnswers[newIndex];
      if (prevAnswer) {
        setSelectedAnswer(prevAnswer);
        setShowFeedback(true);
      } else {
        // This case should ideally not happen if we only allow linear progression, 
        // but if we allow going back from unanswered state (if we add a button for that), 
        // we need to handle it.
        setSelectedAnswer(null);
        setShowFeedback(false);
      }
    }
  };

  const handleNext = () => {
    if (isLastQuestion) {
      onFinish(score, wrongAnswers);
    } else {
      const newIndex = currentIndex + 1;
      setCurrentIndex(newIndex);
      
      const nextAnswer = userAnswers[newIndex];
      if (nextAnswer) {
        setSelectedAnswer(nextAnswer);
        setShowFeedback(true);
      } else {
        setSelectedAnswer(null);
        setShowFeedback(false);
      }
    }
  };

  const handlersRef = React.useRef({
    handleAnswer,
    handleNext,
    handlePrevious,
    handleEasy,
    handleHard,
    handleBrainless
  });

  React.useEffect(() => {
    handlersRef.current = {
      handleAnswer,
      handleNext,
      handlePrevious,
      handleEasy,
      handleHard,
      handleBrainless
    };
  });

  React.useEffect(() => {
    let timer: NodeJS.Timeout;
    if (showFeedback) {
      const isCorrect = normalizeAnswer(selectedAnswer!) === normalizeAnswer(currentQuestion.answer);
      if (isCorrect && !isLastQuestion) {
        timer = setTimeout(() => {
          handlersRef.current.handleNext();
        }, 600);
      }
    }
    return () => clearTimeout(timer);
  }, [showFeedback, selectedAnswer, currentQuestion.answer, isLastQuestion]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const { handleAnswer, handleNext, handlePrevious, handleEasy, handleHard, handleBrainless } = handlersRef.current;
      const currentPending = pendingAnswerRef.current;

      const isKey = (key: string, code1: string, code2: string) => e.key === key || e.code === code1 || e.code === code2;

      const optionsList = currentQuestion.type === 'true-false' 
        ? ['O', 'X'] 
        : (currentQuestion.question.includes('(4)') || currentQuestion.question.includes('（4）') ? ['1', '2', '3', '4'] : ['1', '2', '3']);

      if (!showFeedback) {
        if (isKey('ArrowRight', 'ArrowRight', '') || isKey('ArrowDown', 'ArrowDown', '')) {
          e.preventDefault();
          setPendingAnswer(prev => {
            if (!prev) return optionsList[0];
            const idx = optionsList.indexOf(prev);
            return optionsList[Math.min(idx + 1, optionsList.length - 1)];
          });
        }
        else if (isKey('ArrowLeft', 'ArrowLeft', '') || isKey('ArrowUp', 'ArrowUp', '')) {
          e.preventDefault();
          setPendingAnswer(prev => {
            if (!prev) return optionsList[optionsList.length - 1];
            const idx = optionsList.indexOf(prev);
            return optionsList[Math.max(idx - 1, 0)];
          });
        }
        else if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space' || e.code === 'NumpadEnter') {
          e.preventDefault();
          if (currentPending) {
            handleAnswer(currentPending);
          }
        }
        else {
          if (currentQuestion.type === 'true-false') {
            if (isKey('1', 'Digit1', 'Numpad1')) setPendingAnswer('O');
            if (isKey('2', 'Digit2', 'Numpad2')) setPendingAnswer('X');
          } else {
            const hasOption4 = currentQuestion.question.includes('(4)') || currentQuestion.question.includes('（4）');
            const maxOpt = hasOption4 ? 4 : 3;
            
            if (isKey('1', 'Digit1', 'Numpad1')) setPendingAnswer('1');
            if (isKey('2', 'Digit2', 'Numpad2')) setPendingAnswer('2');
            if (isKey('3', 'Digit3', 'Numpad3')) setPendingAnswer('3');
            if (maxOpt === 4 && isKey('4', 'Digit4', 'Numpad4')) setPendingAnswer('4');
          }
        }
      } else {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight' || e.code === 'Space' || e.code === 'NumpadEnter') {
          e.preventDefault();
          handleNext();
        }
        if (e.key === 'ArrowLeft') handlePrevious();
      }

      if (isKey('7', 'Digit7', 'Numpad7')) handleEasy();
      if (isKey('8', 'Digit8', 'Numpad8')) handleHard();
      if (isKey('9', 'Digit9', 'Numpad9')) handleBrainless();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentQuestion, showFeedback]);

  const formatQuestion = (text: string) => {
    // Remove all existing newlines first to fix broken lines from PDF copy-paste
    let formatted = text.replace(/\n/g, '');
    
    // Replace (1) or （1） with \n\n(1) to separate from question
    formatted = formatted.replace(/([（(]1[）)])/g, '\n\n$1');
    
    // Replace (2), (3), (4) with \n(2), etc. to list them vertically
    formatted = formatted.replace(/([（(][234][）)])/g, '\n$1');
    
    return formatted;
  };

  // Extract options if possible (simple heuristic for " (1) ... (2) ... ")
  // This is a basic extraction, might need refinement based on actual data format
  const renderOptions = () => {
    if (currentQuestion.type === 'true-false') {
      return (
        <div className="grid grid-cols-2 gap-4 mt-6">
          {['O', 'X'].map((opt) => {
             const isSelected = selectedAnswer === opt;
             const isCorrect = normalizeAnswer(currentQuestion.answer) === opt;
             
             let btnClass = "relative p-6 rounded-xl border-2 text-2xl font-bold transition-all flex items-center justify-center gap-2 ";
             if (showFeedback) {
               if (isCorrect) btnClass += "bg-green-100 border-green-500 text-green-700";
               else if (isSelected) btnClass += "bg-red-100 border-red-500 text-red-700";
               else btnClass += "bg-gray-50 border-gray-200 text-gray-400";
             } else {
               btnClass += "bg-white hover:bg-blue-50 cursor-pointer ";
               if (opt === pendingAnswer) {
                 btnClass += "border-blue-500 ring-4 ring-blue-100 text-blue-700 ";
               } else {
                 btnClass += "border-gray-200 text-gray-700 ";
               }
             }

             return (
               <button
                 key={opt}
                 onClick={() => { setPendingAnswer(opt); handleAnswer(opt); }}
                 disabled={showFeedback}
                 className={btnClass}
               >
                 {opt === 'O' ? '○' : 'X'}
                 {!showFeedback && <span className="absolute bottom-1 right-2 text-xs text-gray-400 opacity-50">[{opt === 'O' ? '1' : '2'}]</span>}
               </button>
             );
          })}
        </div>
      );
    }

    // For choice questions, we just show 1, 2, 3, 4 buttons
    // The text usually contains the options inline like (1)... (2)...
    const hasOption4 = currentQuestion.question.includes('(4)') || currentQuestion.question.includes('（4）');
    const options = hasOption4 ? ['1', '2', '3', '4'] : ['1', '2', '3'];

    return (
      <div className={`grid ${hasOption4 ? 'grid-cols-4' : 'grid-cols-3'} gap-3 mt-4 md:mt-6`}>
        {options.map((opt) => {
           const isSelected = selectedAnswer === opt;
           const isCorrect = normalizeAnswer(currentQuestion.answer) === opt;
           
           let btnClass = "relative p-3 md:p-4 rounded-xl border-2 text-xl md:text-lg font-bold md:font-medium transition-all flex items-center justify-center ";
           if (showFeedback) {
             if (isCorrect) btnClass += "bg-green-100 border-green-500 text-green-700";
             else if (isSelected) btnClass += "bg-red-100 border-red-500 text-red-700";
             else btnClass += "bg-gray-50 border-gray-200 text-gray-400";
           } else {
             btnClass += "bg-white hover:bg-blue-50 cursor-pointer ";
             if (opt === pendingAnswer) {
               btnClass += "border-blue-500 ring-4 ring-blue-100 text-blue-700 ";
             } else {
               btnClass += "border-gray-200 text-gray-700 ";
             }
           }

           return (
             <button
               key={opt}
               onClick={() => { setPendingAnswer(opt); handleAnswer(opt); }}
               disabled={showFeedback}
               className={btnClass}
             >
               <span>{opt}</span>
               {!showFeedback && <span className="absolute bottom-1 right-2 text-xs text-gray-400 opacity-50">[{opt}]</span>}
               {showFeedback && isCorrect && <CheckCircle2 className="w-5 h-5 ml-2 hidden md:block" />}
               {showFeedback && isSelected && !isCorrect && <XCircle className="w-5 h-5 ml-2 hidden md:block" />}
             </button>
           );
        })}
      </div>
    );
  };

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-6 min-h-screen flex flex-col">
      <div className="flex justify-between items-center mb-4 md:mb-6">
        <button onClick={onExit} className="text-gray-500 hover:text-gray-700">
          退出
        </button>
        <div className="text-sm font-medium text-gray-500">
          {currentIndex + 1} / {questions.length}
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 md:p-8"
          >
            <div className="mb-2">
              <div className="flex justify-between items-start mb-2">
                <span className="inline-block px-2 py-1 rounded-md bg-blue-100 text-blue-700 text-xs font-semibold">
                  {(currentQuestion as any).bank || '題目'}{currentQuestion.category ? ` (分類 ${currentQuestion.category})` : ''}
                </span>
              </div>
              
              {currentQuestion.description && (
                  <div className="mb-6 p-6 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300 text-center">
                      <div className="text-gray-500 text-sm mb-2 font-bold">標誌特徵描述</div>
                      <div className="text-xl font-bold text-gray-800">{currentQuestion.description}</div>
                  </div>
              )}

              {currentQuestion.imageUrl && !currentQuestion.signData && !currentQuestion.description && (
                <div className="mb-4">
                  <img 
                    src={currentQuestion.imageUrl} 
                    alt="題目圖片" 
                    className="max-w-full h-auto rounded-lg border border-gray-200"
                  />
                </div>
              )}
              <h2 className="text-lg md:text-2xl font-bold text-gray-900 leading-relaxed whitespace-pre-wrap">
                <span className="text-gray-500 mr-2">#{currentQuestion.id}</span>
                {formatQuestion(currentQuestion.question)}
              </h2>
              
              {(() => {
                const stat = getQuestionStat(currentQuestion.id);
                const correct = stat?.correct || 0;
                const incorrect = stat?.incorrect || 0;
                const total = correct + incorrect;
                const rate = total > 0 ? Math.round((correct / total) * 100) : 0;
                
                return (
                  <div className="mt-2 text-xs text-gray-400 flex gap-3">
                    <span>作答次數: {total}</span>
                    <span>正確率: {rate}%</span>
                    <span>(對 {correct} / 錯 {incorrect})</span>
                  </div>
                );
              })()}
            </div>

            {renderOptions()}

            {showFeedback && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 pt-6 border-t border-gray-100"
              >
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className={`text-lg font-bold ${
                    normalizeAnswer(selectedAnswer!) === normalizeAnswer(currentQuestion.answer) 
                      ? 'text-green-600' 
                      : 'text-red-600'
                  }`}>
                    {normalizeAnswer(selectedAnswer!) === normalizeAnswer(currentQuestion.answer) 
                      ? '答對了！' 
                      : (
                          <div className="flex flex-col gap-1">
                            <span>答錯了，正確答案是 {currentQuestion.answer}</span>
                          </div>
                      )}
                  </div>
                  
                  <div className="grid grid-cols-2 md:flex md:flex-row items-center gap-3 w-full md:w-auto mt-4 md:mt-0">
                    <button
                        onClick={handlePrevious}
                        disabled={currentIndex === 0}
                        className={`px-4 py-2 rounded-lg font-medium border transition-colors flex items-center justify-center gap-2 ${
                            currentIndex === 0
                            ? 'bg-gray-50 border-gray-200 text-gray-300 cursor-not-allowed'
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                    >
                        上一題
                    </button>

                    <button
                        onClick={handleEasy}
                        className={`px-4 py-2 rounded-lg font-medium border transition-colors flex items-center justify-center gap-2 ${
                            isEasy 
                            ? 'bg-green-100 border-green-200 text-green-700 hover:bg-green-200' 
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                    >
                        <Smile className={`w-4 h-4 ${isEasy ? 'fill-current' : ''}`} />
                        {isEasy ? '已標記簡單' : '標記簡單'}
                        <span className="ml-1 text-xs opacity-50">[7]</span>
                    </button>

                    <button
                        onClick={handleHard}
                        className={`px-4 py-2 rounded-lg font-medium border transition-colors flex items-center justify-center gap-2 ${
                            isHard 
                            ? 'bg-purple-100 border-purple-200 text-purple-700 hover:bg-purple-200' 
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                    >
                        <AlertTriangle className={`w-4 h-4 ${isHard ? 'fill-current' : ''}`} />
                        {isHard ? '已加入常錯' : '加入常錯'}
                        <span className="ml-1 text-xs opacity-50">[8]</span>
                    </button>

                    <button
                        onClick={handleBrainless}
                        className={`px-4 py-2 rounded-lg font-medium border transition-colors flex items-center justify-center gap-2 ${
                            isBrainless 
                            ? 'bg-orange-100 border-orange-200 text-orange-700 hover:bg-orange-200' 
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                    >
                        <Zap className={`w-4 h-4 ${isBrainless ? 'fill-current' : ''}`} />
                        {isBrainless ? '已標記無腦' : '標記無腦'}
                        <span className="ml-1 text-xs opacity-50">[9]</span>
                    </button>
                    
                    <button
                        onClick={handleNext}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                    >
                        {isLastQuestion ? '查看結果' : '下一題'}
                        <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
