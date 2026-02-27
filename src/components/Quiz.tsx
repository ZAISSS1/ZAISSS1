import React from 'react';
import { CheckCircle2, XCircle, ArrowRight, ArrowLeft, ArrowUp, Undo2, Ban, Car, Bike, User, Construction, TrainFront, Footprints, Minus, ArrowUpRight, ArrowUpLeft, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Question } from '../types';
import { normalizeAnswer } from '../utils/parser';
import { saveHistory, getQuestionStat } from '../utils/storage';

interface QuizProps {
  questions: Question[];
  onFinish: (score: number, wrongAnswers: Question[]) => void;
  onExit: () => void;
}

export const TrafficSign = ({ data }: { data: NonNullable<Question['signData']> }) => {
  const { type, text, color, border, icon } = data as any;
  
  const getIcon = () => {
    const iconProps = { size: 64, strokeWidth: 3 };
    const iconColor = color === 'blue' || color === 'red' ? 'white' : 'black';
    
    switch (icon) {
        case 'arrow-left': return <ArrowLeft {...iconProps} color={iconColor} />;
        case 'arrow-right': return <ArrowRight {...iconProps} color={iconColor} />;
        case 'arrow-up': return <ArrowUp {...iconProps} color={iconColor} />;
        case 'turn-left': return <ArrowUpLeft {...iconProps} color={iconColor} />;
        case 'turn-right': return <ArrowUpRight {...iconProps} color={iconColor} />;
        case 'u-turn': return <Undo2 {...iconProps} color={iconColor} />;
        case 'no-entry': return <Minus {...iconProps} size={80} color={iconColor} />;
        case 'car': return <Car {...iconProps} color={iconColor} />;
        case 'bike': return <Bike {...iconProps} color={iconColor} />;
        case 'pedestrian': return <User {...iconProps} color={iconColor} />;
        case 'children': return <div className="flex"><User {...iconProps} size={48} color={iconColor} /><User {...iconProps} size={32} color={iconColor} /></div>;
        case 'construction': return <Construction {...iconProps} color={iconColor} />;
        case 'train': return <TrainFront {...iconProps} color={iconColor} />;
        case 'circle': return <RefreshCw {...iconProps} color={iconColor} />;
        default: return <span style={{ fontSize: '2rem', color: iconColor }}>{text}</span>;
    }
  };

  const getStyles = () => {
    const base = "flex items-center justify-center text-center font-bold shadow-md relative overflow-hidden";
    
    // Common slash for prohibition signs
    const Slash = () => (
        <div className="absolute w-[120%] h-[10%] bg-[#C1272D] rotate-[-45deg] transform origin-center z-20" style={{top: '45%', left: '-10%'}}></div>
    );

    switch (type) {
      case 'circle':
        return (
            <div className={base} style={{
                width: '150px',
                height: '150px',
                borderRadius: '50%',
                backgroundColor: color === 'white' ? 'white' : (color === 'blue' ? '#0055A4' : '#C1272D'),
                border: border === 'red' ? '12px solid #C1272D' : (border === 'white' ? '4px solid white' : 'none'),
            }}>
                {getIcon()}
                {data.slash && <Slash />}
            </div>
        );
      case 'triangle':
        return (
            <div className="w-44 h-40 relative flex items-center justify-center drop-shadow-md">
                <svg viewBox="0 0 100 90" className="w-full h-full">
                    <path d="M50 5 L95 85 L5 85 Z" fill="white" stroke="#C1272D" strokeWidth="8" strokeLinejoin="round" />
                </svg>
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/3 z-10">
                    {getIcon()}
                </div>
            </div>
        );
      case 'inverted-triangle':
        return (
            <div className="w-44 h-40 relative flex items-center justify-center drop-shadow-md">
                <svg viewBox="0 0 100 90" className="w-full h-full">
                    <path d="M5 5 L95 5 L50 85 Z" fill="white" stroke="#C1272D" strokeWidth="8" strokeLinejoin="round" />
                </svg>
                <div className="absolute top-1/3 left-1/2 transform -translate-x-1/2 -translate-y-1/4 z-10">
                    <span style={{ fontSize: '2.5rem', color: '#C1272D' }}>讓</span>
                </div>
            </div>
        );
      case 'octagon':
        return (
            <div className="w-40 h-40 relative flex items-center justify-center drop-shadow-md">
                <svg viewBox="0 0 100 100" className="w-full h-full">
                    <polygon points="30,0 70,0 100,30 100,70 70,100 30,100 0,70 0,30" fill="#C1272D" stroke="white" strokeWidth="3" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span style={{ fontSize: '3rem', color: 'white' }}>停</span>
                </div>
            </div>
        );
      case 'square':
        return (
            <div className={base} style={{
                width: '140px',
                height: '140px',
                backgroundColor: color === 'blue' ? '#0055A4' : 'white',
                border: border === 'white' ? '2px solid white' : 'none',
                borderRadius: '12px'
            }}>
                {getIcon()}
            </div>
        );
      case 'diamond':
        return (
            <div className="w-40 h-40 relative flex items-center justify-center drop-shadow-md">
                <div className="w-28 h-28 bg-[#FF9900] border-4 border-black transform rotate-45 flex items-center justify-center">
                    <div className="transform -rotate-45">
                        {getIcon()}
                    </div>
                </div>
            </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="mb-6 flex justify-center">
        {getStyles()}
    </div>
  );
};

export default function Quiz({ questions, onFinish, onExit }: QuizProps) {
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [score, setScore] = React.useState(0);
  const [showFeedback, setShowFeedback] = React.useState(false);
  const [selectedAnswer, setSelectedAnswer] = React.useState<string | null>(null);
  const [wrongAnswers, setWrongAnswers] = React.useState<Question[]>([]);

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;

  const handleAnswer = (answer: string) => {
    if (showFeedback) return;
    
    setSelectedAnswer(answer);
    setShowFeedback(true);

    const isCorrect = normalizeAnswer(answer) === normalizeAnswer(currentQuestion.answer);
    if (isCorrect) {
      setScore(s => s + 1);
    } else {
      setWrongAnswers(prev => [...prev, currentQuestion]);
    }
    
    // Save statistics
    saveHistory(currentQuestion.id, isCorrect);

    // Auto advance after a short delay if correct, or let user read if wrong?
    // Let's require manual advance to let user see the correct answer.
  };

  const handleNext = () => {
    if (isLastQuestion) {
      onFinish(score, wrongAnswers);
    } else {
      setCurrentIndex(i => i + 1);
      setShowFeedback(false);
      setSelectedAnswer(null);
    }
  };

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
             
             let btnClass = "p-6 rounded-xl border-2 text-2xl font-bold transition-all flex items-center justify-center gap-2 ";
             if (showFeedback) {
               if (isCorrect) btnClass += "bg-green-100 border-green-500 text-green-700";
               else if (isSelected) btnClass += "bg-red-100 border-red-500 text-red-700";
               else btnClass += "bg-gray-50 border-gray-200 text-gray-400";
             } else {
               btnClass += "bg-white border-gray-200 hover:border-blue-500 hover:bg-blue-50 text-gray-700 cursor-pointer";
             }

             return (
               <button
                 key={opt}
                 onClick={() => handleAnswer(opt)}
                 disabled={showFeedback}
                 className={btnClass}
               >
                 {opt === 'O' ? '○' : 'X'}
               </button>
             );
          })}
        </div>
      );
    }

    // For choice questions, we just show 1, 2, 3, 4 buttons
    // The text usually contains the options inline like (1)... (2)...
    return (
      <div className="grid grid-cols-4 gap-3 mt-4 md:mt-6">
        {['1', '2', '3', '4'].map((opt) => {
           const isSelected = selectedAnswer === opt;
           const isCorrect = normalizeAnswer(currentQuestion.answer) === opt;
           
           let btnClass = "p-3 md:p-4 rounded-xl border-2 text-xl md:text-lg font-bold md:font-medium transition-all flex items-center justify-center ";
           if (showFeedback) {
             if (isCorrect) btnClass += "bg-green-100 border-green-500 text-green-700";
             else if (isSelected) btnClass += "bg-red-100 border-red-500 text-red-700";
             else btnClass += "bg-gray-50 border-gray-200 text-gray-400";
           } else {
             btnClass += "bg-white border-gray-200 hover:border-blue-500 hover:bg-blue-50 text-gray-700 cursor-pointer";
           }

           return (
             <button
               key={opt}
               onClick={() => handleAnswer(opt)}
               disabled={showFeedback}
               className={btnClass}
             >
               <span>{opt}</span>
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
              <span className="inline-block px-2 py-1 rounded-md bg-blue-100 text-blue-700 text-xs font-semibold mb-2">
                {currentQuestion.category ? `分類 ${currentQuestion.category}` : (currentQuestion as any).bank || '題目'}
              </span>
              
              {currentQuestion.signData && (
                 <TrafficSign data={currentQuestion.signData} />
              )}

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
                if (stat) {
                  const total = stat.correct + stat.incorrect;
                  const rate = total > 0 ? Math.round((stat.correct / total) * 100) : 0;
                  return (
                    <div className="mt-2 text-xs text-gray-400 flex gap-3">
                      <span>作答次數: {total}</span>
                      <span>正確率: {rate}%</span>
                      <span>(對 {stat.correct} / 錯 {stat.incorrect})</span>
                    </div>
                  );
                }
                return null;
              })()}
            </div>

            {renderOptions()}

            {showFeedback && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 pt-6 border-t border-gray-100"
              >
                <div className="flex items-center justify-between">
                  <div className={`text-lg font-bold ${
                    normalizeAnswer(selectedAnswer!) === normalizeAnswer(currentQuestion.answer) 
                      ? 'text-green-600' 
                      : 'text-red-600'
                  }`}>
                    {normalizeAnswer(selectedAnswer!) === normalizeAnswer(currentQuestion.answer) 
                      ? '答對了！' 
                      : `答錯了，正確答案是 ${currentQuestion.answer}`}
                  </div>
                  <button
                    onClick={handleNext}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"
                  >
                    {isLastQuestion ? '查看結果' : '下一題'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
