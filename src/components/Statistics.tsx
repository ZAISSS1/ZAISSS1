import React from 'react';
import { ArrowLeft, Trash2, PieChart } from 'lucide-react';
import { getHistory, clearHistory, QuizHistory, QuizStat } from '../utils/storage';
import { allQuestions } from '../data';

interface StatisticsProps {
  onBack: () => void;
}

export default function Statistics({ onBack }: StatisticsProps) {
  const [history, setHistory] = React.useState<QuizHistory>({});
  const [activeTab, setActiveTab] = React.useState<'overview' | 'details'>('overview');

  React.useEffect(() => {
    setHistory(getHistory());
  }, []);

  const handleClear = () => {
    if (confirm('確定要清除所有測驗記錄嗎？')) {
      clearHistory();
      setHistory({});
    }
  };

  // Calculate stats by category
  const statsByCategory = React.useMemo(() => {
    const stats: Record<string, { total: number, attempted: number, correct: number, incorrect: number }> = {};
    
    allQuestions.forEach(q => {
      const bank = (q as any).bank || '其他';
      if (!stats[bank]) {
        stats[bank] = { total: 0, attempted: 0, correct: 0, incorrect: 0 };
      }
      stats[bank].total++;
      
      const qStat = history[q.id];
      if (qStat) {
        stats[bank].attempted++;
        stats[bank].correct += qStat.correct;
        stats[bank].incorrect += qStat.incorrect;
      }
    });
    
    return stats;
  }, [history]);

  const totalQuestions = allQuestions.length;
  
  // Create a Set of valid question IDs for efficient lookup
  const validQuestionIds = React.useMemo(() => new Set(allQuestions.map(q => q.id)), []);
  
  // Filter history to only include currently existing questions
  const validHistoryEntries = Object.entries(history).filter(([id]) => validQuestionIds.has(id)) as [string, QuizStat][];
  
  const totalAttempted = validHistoryEntries.length;
  const totalCorrect = validHistoryEntries.reduce((acc, [_, curr]) => acc + curr.correct, 0);
  const totalIncorrect = validHistoryEntries.reduce((acc, [_, curr]) => acc + curr.incorrect, 0);
  const totalAnswers = totalCorrect + totalIncorrect;
  const accuracy = totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto p-4 min-h-screen">
      <div className="flex justify-between items-center mb-8">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          返回
        </button>
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <PieChart className="w-6 h-6 text-blue-600" />
          測驗統計
        </h1>
        <button 
          onClick={handleClear}
          className="flex items-center gap-2 text-red-500 hover:text-red-700 transition-colors px-3 py-1 rounded-lg hover:bg-red-50"
        >
          <Trash2 className="w-4 h-4" />
          清除記錄
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
          <div className="text-gray-500 text-sm mb-1">總題數</div>
          <div className="text-2xl font-bold text-gray-800">{totalQuestions}</div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
          <div className="text-gray-500 text-sm mb-1">已練習題數</div>
          <div className="text-2xl font-bold text-blue-600">{totalAttempted}</div>
          <div className="text-xs text-gray-400">覆蓋率 {Math.round((totalAttempted / totalQuestions) * 100)}%</div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
          <div className="text-gray-500 text-sm mb-1">總答題次數</div>
          <div className="text-2xl font-bold text-gray-800">{totalAnswers}</div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
          <div className="text-gray-500 text-sm mb-1">整體正確率</div>
          <div className={`text-2xl font-bold ${accuracy >= 80 ? 'text-green-600' : accuracy >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
            {accuracy}%
          </div>
        </div>
      </div>

      {/* Category Stats */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-8">
        <div className="p-4 border-b border-gray-100 bg-gray-50 font-medium text-gray-700">
          分類統計
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100 text-sm text-gray-500">
                <th className="p-4 font-medium">題庫分類</th>
                <th className="p-4 font-medium">總題數</th>
                <th className="p-4 font-medium">已練習</th>
                <th className="p-4 font-medium">答對/答錯</th>
                <th className="p-4 font-medium">正確率</th>
              </tr>
            </thead>
            <tbody>
              {(Object.entries(statsByCategory) as [string, { total: number, attempted: number, correct: number, incorrect: number }][]).map(([bank, stat]) => {
                const bankAccuracy = (stat.correct + stat.incorrect) > 0 
                  ? Math.round((stat.correct / (stat.correct + stat.incorrect)) * 100) 
                  : 0;
                
                return (
                  <tr key={bank} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="p-4 font-medium text-gray-800">{bank}</td>
                    <td className="p-4 text-gray-600">{stat.total}</td>
                    <td className="p-4 text-gray-600">
                      {stat.attempted} 
                      <span className="text-xs text-gray-400 ml-1">
                        ({Math.round((stat.attempted / stat.total) * 100)}%)
                      </span>
                    </td>
                    <td className="p-4 text-gray-600">
                      <span className="text-green-600">{stat.correct}</span>
                      <span className="mx-1">/</span>
                      <span className="text-red-600">{stat.incorrect}</span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${
                              bankAccuracy >= 80 ? 'bg-green-500' : 
                              bankAccuracy >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${bankAccuracy}%` }}
                          />
                        </div>
                        <span className="text-sm text-gray-600">{bankAccuracy}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
