import React from 'react';
import { ArrowLeft, Trash2, PieChart, Calendar, RotateCcw, AlertTriangle, Trophy } from 'lucide-react';
import { getHistory, clearHistory, QuizHistory, QuizStat, getDailyStats, DailyStats, resetQuestionsHistory, getRealTestHistory, RealTestRecord } from '../utils/storage';
import { allQuestions } from '../data';

interface StatisticsProps {
  onBack: () => void;
}

export default function Statistics({ onBack }: StatisticsProps) {
  const [history, setHistory] = React.useState<QuizHistory>({});
  const [dailyStats, setDailyStats] = React.useState<DailyStats>({});
  const [realTestHistory, setRealTestHistory] = React.useState<RealTestRecord[]>([]);
  const [showResetModal, setShowResetModal] = React.useState(false);
  const [resetTarget, setResetTarget] = React.useState<{type: 'all' | 'bank', name?: string} | null>(null);

  React.useEffect(() => {
    setHistory(getHistory());
    setDailyStats(getDailyStats());
    setRealTestHistory(getRealTestHistory());
  }, []);

  const handleClear = () => {
    setResetTarget({ type: 'all' });
    setShowResetModal(true);
  };

  const handleResetBank = (bank: string) => {
    setResetTarget({ type: 'bank', name: bank });
    setShowResetModal(true);
  };

  const confirmReset = () => {
    if (!resetTarget) return;

    if (resetTarget.type === 'all') {
      clearHistory();
      setHistory({});
      setDailyStats({});
      setRealTestHistory([]);
    } else if (resetTarget.type === 'bank' && resetTarget.name) {
      const questionsToReset = allQuestions
        .filter(q => ((q as any).bank || '其他') === resetTarget.name)
        .map(q => q.id);
      
      resetQuestionsHistory(questionsToReset);
      setHistory(getHistory()); // Refresh local state
    }
    
    setShowResetModal(false);
    setResetTarget(null);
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
        if (qStat.correct > 0 || qStat.incorrect > 0) {
          stats[bank].attempted++;
        }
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

      {/* Daily Stats */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-8">
        <div className="p-4 border-b border-gray-100 bg-gray-50 font-medium text-gray-700 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-500" />
          每日錯題統計
        </div>
        <div className="p-6 overflow-x-auto">
            {Object.keys(dailyStats).length > 0 ? (
                <div className="h-64 flex items-end gap-4 min-w-max pb-12 pl-4 pt-8">
                    {Object.entries(dailyStats)
                        .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
                        .slice(-14) // Show last 14 days
                        .map(([date, count]) => (
                        <div key={date} className="flex flex-col items-center justify-end h-full w-12 group relative">
                            <div className="text-xs text-gray-500 font-medium mb-1">{count as number}</div>
                            <div 
                                className="w-full bg-red-400 rounded-t-lg hover:bg-red-500 transition-all duration-300"
                                style={{ height: `${Math.max((count as number) * 5, 4)}px`, minHeight: '4px' }}
                            >
                            </div>
                            <div className="absolute bottom-full mb-2 hidden group-hover:block bg-gray-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-10 shadow-lg">
                                {date}: {count as number} 題錯誤
                            </div>
                            <div className="absolute top-full mt-2 text-[10px] text-gray-400 transform -rotate-45 origin-top-left whitespace-nowrap">
                                {date.slice(5)}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center text-gray-400 py-8">目前尚無每日錯題記錄</div>
            )}
        </div>
      </div>

      {/* Real Test History */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-8">
        <div className="p-4 border-b border-gray-100 bg-gray-50 font-medium text-gray-700 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-pink-500" />
          真實測驗記錄
        </div>
        <div className="overflow-x-auto">
          {realTestHistory.length > 0 ? (
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-100 text-sm text-gray-500">
                  <th className="p-4 font-medium">測驗時間</th>
                  <th className="p-4 font-medium">測驗份數</th>
                  <th className="p-4 font-medium">分數</th>
                  <th className="p-4 font-medium">正確率</th>
                </tr>
              </thead>
              <tbody>
                {[...realTestHistory].sort((a, b) => b.date - a.date).map((record, idx) => (
                  <tr key={idx} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="p-4 text-gray-800">
                      {new Date(record.date).toLocaleString('zh-TW')}
                    </td>
                    <td className="p-4 text-gray-600">
                      {(() => {
                        const totalTests = Math.ceil(allQuestions.length / 50);
                        const hardQuestionIds = new Set(Object.keys(history).filter(id => history[id].isHard && validQuestionIds.has(id)));
                        const hardTestCount = Math.max(1, Math.ceil(hardQuestionIds.size / 50));
                        
                        if (record.testId <= totalTests) {
                          return `測驗 ${String(record.testId).padStart(2, '0')}`;
                        } else if (record.testId <= totalTests + hardTestCount) {
                          return `測驗 ${totalTests + 1}-${record.testId - totalTests} (常錯題目)`;
                        } else {
                          return `測驗 ${totalTests + 2}-${record.testId - totalTests - hardTestCount} (大魔王題目)`;
                        }
                      })()}
                    </td>
                    <td className="p-4 font-medium text-gray-800">
                      {record.accuracy} 分
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        record.accuracy >= 80 ? 'bg-green-100 text-green-800' :
                        record.accuracy >= 60 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {record.accuracy}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center text-gray-400 py-8">目前尚無真實測驗記錄</div>
          )}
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
                <th className="p-4 font-medium">已練習(不重複)</th>
                <th className="p-4 font-medium">未練習</th>
                <th className="p-4 font-medium">答對/答錯</th>
                <th className="p-4 font-medium">已更正</th>
                <th className="p-4 font-medium">正確率</th>
                <th className="p-4 font-medium text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {(Object.entries(statsByCategory) as [string, { total: number, attempted: number, correct: number, incorrect: number }][]).map(([bank, stat]) => {
                const bankAccuracy = (stat.correct + stat.incorrect) > 0 
                  ? Math.round((stat.correct / (stat.correct + stat.incorrect)) * 100) 
                  : 0;
                const remaining = stat.total - stat.attempted;
                
                // Calculate corrected count for this bank
                let correctedCount = 0;
                allQuestions.forEach(q => {
                    const qBank = (q as any).bank || '其他';
                    if (qBank === bank) {
                        const qStat = history[q.id];
                        if (qStat && qStat.incorrect > 0 && qStat.lastResult === true) {
                            correctedCount++;
                        }
                    }
                });
                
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
                      {remaining}
                      <span className="text-xs text-gray-400 ml-1">
                        ({Math.round((remaining / stat.total) * 100)}%)
                      </span>
                    </td>
                    <td className="p-4 text-gray-600">
                      <span className="text-green-600">{stat.correct}</span>
                      <span className="mx-1">/</span>
                      <span className="text-red-600">{stat.incorrect}</span>
                    </td>
                    <td className="p-4 text-gray-600">
                        <span className="text-blue-600 font-medium">{correctedCount}</span>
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
                    <td className="p-4 text-right">
                        <button
                            onClick={() => handleResetBank(bank)}
                            className="text-gray-400 hover:text-red-500 transition-colors p-2 rounded-full hover:bg-red-50"
                            title="重置此題庫統計"
                        >
                            <RotateCcw className="w-4 h-4" />
                        </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showResetModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <h3 className="text-xl font-bold mb-2 text-center text-gray-900">
              {resetTarget?.type === 'all' ? '清除所有記錄' : `重置「${resetTarget?.name}」`}
            </h3>
            <p className="text-gray-500 text-center mb-6 text-sm">
              {resetTarget?.type === 'all' 
                ? '確定要清除所有測驗記錄嗎？此動作無法復原。' 
                : '確定要重置此題庫的統計數據嗎？這將清除答題記錄，讓您重新開始。收藏與常錯標記將會保留。'}
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowResetModal(false)}
                className="flex-1 py-2.5 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl font-bold transition-colors"
              >
                取消
              </button>
              <button 
                onClick={confirmReset}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors shadow-lg shadow-red-200"
              >
                確定重置
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
