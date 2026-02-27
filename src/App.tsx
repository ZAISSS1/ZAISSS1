import React from 'react';
import { carRegulationsQuestions, mechChoiceQuestions, envKnowledgeQuestions, integritySafetyQuestions } from './data';
import Quiz from './components/Quiz';
import Statistics from './components/Statistics';
import UploadQuiz from './components/UploadQuiz';
import { Car, Wrench, BookOpen, Trophy, RotateCcw, Leaf, Shield, PieChart, Plus, Upload, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { Question } from './types';
import { getHistory } from './utils/storage';

type View = 'home' | 'quiz' | 'result' | 'stats' | 'upload';

interface CustomQuiz {
  id: string;
  name: string;
  questions: Question[];
}

export default function App() {
  const [view, setView] = React.useState<View>('home');
  const [selectedBank, setSelectedBank] = React.useState<string | null>(null);
  const [quizQuestions, setQuizQuestions] = React.useState<any[]>([]);
  const [score, setScore] = React.useState(0);
  const [wrongAnswers, setWrongAnswers] = React.useState<any[]>([]);
  const [customQuizzes, setCustomQuizzes] = React.useState<CustomQuiz[]>([]);

  const [showComprehensiveModal, setShowComprehensiveModal] = React.useState(false);

  const startQuiz = (bank: string, count: number = 20) => {
    let questions: any[] = [];
    
    if (bank === 'car') questions = [...carRegulationsQuestions];
    else if (bank === 'mech-choice') questions = [...mechChoiceQuestions];
    else if (bank === 'env') questions = [...envKnowledgeQuestions];
    else if (bank === 'integrity') questions = [...integritySafetyQuestions];
    else if (bank === 'wrong') {
        const history = getHistory();
        const allQs = [
            ...carRegulationsQuestions,
            ...mechChoiceQuestions,
            ...envKnowledgeQuestions,
            ...integritySafetyQuestions,
            ...customQuizzes.flatMap(q => q.questions)
        ];
        
        // Filter questions that have been answered incorrectly at least once
        questions = allQs.filter(q => {
            const stat = history[q.id];
            return stat && stat.incorrect > 0;
        });

        // Sort by most incorrect answers
        questions.sort((a, b) => {
            const statA = history[a.id];
            const statB = history[b.id];
            return statB.incorrect - statA.incorrect;
        });
    }
    else if (bank === 'all') {
        questions = [
            ...carRegulationsQuestions.map(q => ({...q, bank: '汽車法規'})),
            ...mechChoiceQuestions.map(q => ({...q, bank: '機械常識'})),
            ...envKnowledgeQuestions.map(q => ({...q, bank: '環保常識'})),
            ...integritySafetyQuestions.map(q => ({...q, bank: '廉政及職安'})),
            ...customQuizzes.flatMap(q => q.questions.map(qq => ({...qq, bank: q.name})))
        ];
    } else {
        // Check custom quizzes
        const custom = customQuizzes.find(q => q.id === bank);
        if (custom) {
            questions = [...custom.questions];
        }
    }

    // Shuffle and slice (except for 'wrong' bank which is sorted by frequency)
    if (questions.length > 0) {
        if (bank !== 'wrong') {
            questions = questions.sort(() => Math.random() - 0.5).slice(0, count);
        } else {
            // For wrong questions, take top 50 most frequent mistakes
            questions = questions.slice(0, 50);
        }
    } else {
        if (bank === 'wrong') {
            alert('目前沒有答錯的題目記錄！太棒了！');
        } else {
            alert('此題庫目前沒有題目。');
        }
        return;
    }

    setQuizQuestions(questions);
    setSelectedBank(bank);
    setView('quiz');
    setShowComprehensiveModal(false);
  };

  const handleFinish = (finalScore: number, wrong: any[]) => {
    setScore(finalScore);
    setWrongAnswers(wrong);
    setView('result');
  };

  const handleUpload = (name: string, questions: Question[]) => {
    const newQuiz: CustomQuiz = {
      id: `custom-${Date.now()}`,
      name,
      questions
    };
    setCustomQuizzes([...customQuizzes, newQuiz]);
    setView('home');
  };

  if (view === 'quiz') {
    return (
      <Quiz 
        questions={quizQuestions} 
        onFinish={handleFinish} 
        onExit={() => setView('home')} 
      />
    );
  }

  if (view === 'stats') {
    return <Statistics onBack={() => setView('home')} />;
  }

  if (view === 'upload') {
    return <UploadQuiz onUpload={handleUpload} onCancel={() => setView('home')} />;
  }

  if (view === 'result') {
    return (
      <div className="max-w-2xl mx-auto p-6 min-h-screen flex flex-col items-center justify-center">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white rounded-3xl shadow-xl p-8 w-full text-center border border-gray-100"
        >
          <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Trophy className="w-10 h-10 text-yellow-600" />
          </div>
          
          <h2 className="text-3xl font-bold text-gray-900 mb-2">測驗完成！</h2>
          <p className="text-gray-500 mb-8">您的得分</p>
          
          <div className="text-6xl font-black text-blue-600 mb-8">
            {score} <span className="text-2xl text-gray-400 font-medium">/ {quizQuestions.length}</span>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-green-50 p-4 rounded-2xl">
              <div className="text-green-600 font-bold text-xl">{score}</div>
              <div className="text-green-800 text-sm">答對</div>
            </div>
            <div className="bg-red-50 p-4 rounded-2xl">
              <div className="text-red-600 font-bold text-xl">{quizQuestions.length - score}</div>
              <div className="text-red-800 text-sm">答錯</div>
            </div>
          </div>

          <button 
            onClick={() => setView('home')}
            className="w-full py-4 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition-all flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-5 h-5" />
            返回首頁
          </button>
        </motion.div>

        {wrongAnswers.length > 0 && (
            <div className="mt-8 w-full">
                <h3 className="text-xl font-bold text-gray-800 mb-4">錯題回顧</h3>
                <div className="space-y-4">
                    {wrongAnswers.map((q, i) => (
                        <div key={i} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                            <div className="flex gap-2 mb-2">
                                <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded font-medium">錯誤</span>
                                <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded font-medium">{q.id}</span>
                            </div>
                            <p className="font-medium text-gray-900 mb-4 whitespace-pre-wrap">{q.question}</p>
                            <div className="text-sm text-green-600 font-bold">正確答案：{q.answer}</div>
                        </div>
                    ))}
                </div>
            </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8 md:mb-12 text-center pt-8 md:pt-12 relative">
          <div className="absolute right-0 top-0 md:top-12 flex gap-2">
            <button
              onClick={() => setView('upload')}
              className="p-2 md:p-3 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
              title="上傳題庫"
            >
              <Upload className="w-5 h-5 md:w-6 md:h-6" />
            </button>
            <button
              onClick={() => setView('stats')}
              className="p-2 md:p-3 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
              title="測驗統計"
            >
              <PieChart className="w-5 h-5 md:w-6 md:h-6" />
            </button>
          </div>
          <h1 className="text-2xl md:text-4xl font-black text-gray-900 mb-2 md:mb-4 tracking-tight">
            職業駕駛執照 & 清潔隊員<br/>
            <span className="text-blue-600">線上模擬測驗</span>
          </h1>
          <p className="text-gray-500 text-sm md:text-lg">
            收錄汽車法規、機械常識、環保常識等題庫，幫助您輕鬆考取。
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <Card 
            title="汽車法規" 
            count={carRegulationsQuestions.length} 
            icon={<Car className="w-6 h-6" />}
            onClick={() => startQuiz('car', carRegulationsQuestions.length)}
            color="bg-blue-500"
          />
          <Card 
            title="機械常識" 
            count={mechChoiceQuestions.length} 
            icon={<Wrench className="w-6 h-6" />}
            onClick={() => startQuiz('mech-choice', mechChoiceQuestions.length)}
            color="bg-orange-500"
          />
          <Card 
            title="環保常識" 
            count={envKnowledgeQuestions.length} 
            icon={<Leaf className="w-6 h-6" />}
            onClick={() => startQuiz('env', envKnowledgeQuestions.length)}
            color="bg-emerald-500"
          />
          <Card 
            title="廉政及職業安全衛生" 
            count={integritySafetyQuestions.length} 
            icon={<Shield className="w-6 h-6" />}
            onClick={() => startQuiz('integrity', integritySafetyQuestions.length)}
            color="bg-indigo-500"
          />
          
          {/* Custom Quizzes */}
          {customQuizzes.map((quiz) => (
            <Card 
                key={quiz.id}
                title={quiz.name}
                count={quiz.questions.length}
                icon={<BookOpen className="w-6 h-6" />}
                onClick={() => startQuiz(quiz.id, quiz.questions.length)}
                color="bg-pink-500"
            />
          ))}

          <Card 
            title="綜合模擬測驗" 
            count={20} 
            subtitle="可自選 20 / 50 / 100 題"
            icon={<BookOpen className="w-6 h-6" />}
            onClick={() => setShowComprehensiveModal(true)}
            color="bg-purple-500"
          />

          <Card 
            title="錯題複習" 
            count={0} 
            subtitle="針對曾答錯的題目加強練習"
            icon={<AlertCircle className="w-6 h-6" />}
            onClick={() => startQuiz('wrong', 50)}
            color="bg-red-500"
          />
        </div>
        
        {showComprehensiveModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl"
                >
                    <h3 className="text-xl font-bold mb-4 text-center">選擇測驗題數</h3>
                    <div className="space-y-3">
                        <button 
                            onClick={() => startQuiz('all', 20)}
                            className="w-full py-3 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl font-bold transition-colors"
                        >
                            20 題 (快速複習)
                        </button>
                        <button 
                            onClick={() => startQuiz('all', 50)}
                            className="w-full py-3 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl font-bold transition-colors"
                        >
                            50 題 (標準模擬)
                        </button>
                        <button 
                            onClick={() => startQuiz('all', 100)}
                            className="w-full py-3 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl font-bold transition-colors"
                        >
                            100 題 (深度挑戰)
                        </button>
                    </div>
                    <button 
                        onClick={() => setShowComprehensiveModal(false)}
                        className="mt-6 w-full py-2 text-gray-400 hover:text-gray-600 font-medium"
                    >
                        取消
                    </button>
                </motion.div>
            </div>
        )}
        
        <footer className="mt-16 text-center text-gray-400 text-sm">
            資料來源：交通部公路局、新北市政府環境保護局
        </footer>
      </div>
    </div>
  );
}

function Card({ title, count, icon, onClick, color, subtitle }: any) {
    // Import CheckCircle2 locally if needed, but it's passed as prop or used from parent scope if imported.
    // Actually icon is passed as ReactNode.
  return (
    <motion.button
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="bg-white p-5 md:p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all text-left group relative overflow-hidden"
    >
      <div className={`absolute top-0 right-0 w-24 h-24 ${color} opacity-5 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110`} />
      
      <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center text-white mb-4 shadow-lg shadow-${color.split('-')[1]}-200`}>
        {icon}
      </div>
      
      <h3 className="text-xl font-bold text-gray-900 mb-1">{title}</h3>
      <p className="text-gray-500 font-medium">
        {subtitle ? subtitle : `共 ${count} 題`}
      </p>
    </motion.button>
  );
}


