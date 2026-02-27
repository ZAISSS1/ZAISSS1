import React from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { Question } from '../types';
import { TrafficSign } from './Quiz'; // We'll need to export TrafficSign from Quiz or move it to a shared component

interface StudyListProps {
  questions: Question[];
  onBack: () => void;
  title: string;
}

export default function StudyList({ questions, onBack, title }: StudyListProps) {
  const [searchTerm, setSearchTerm] = React.useState('');

  const filteredQuestions = React.useMemo(() => {
    return questions.filter(q => 
      q.question.includes(searchTerm) || 
      q.id.includes(searchTerm) ||
      (q.category && q.category.includes(searchTerm))
    );
  }, [questions, searchTerm]);

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-6 sticky top-4 z-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button 
                onClick={onBack}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <ArrowLeft className="w-6 h-6 text-gray-600" />
              </button>
              <h1 className="text-xl font-bold text-gray-900">{title} (閱覽模式)</h1>
              <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                共 {questions.length} 題
              </span>
            </div>
            
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="搜尋題目或編號..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>
          </div>
        </div>

        {/* List */}
        <div className="space-y-4">
          {filteredQuestions.map((q) => (
            <div key={q.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
              <div className="p-6">
                <div className="flex flex-col md:flex-row gap-6">
                  {/* Left: Sign/Image */}
                  <div className="flex-shrink-0 flex items-center justify-center bg-gray-50 rounded-lg w-full md:w-48 h-48 border border-gray-100">
                    {q.signData ? (
                      <div className="scale-75 transform">
                        <TrafficSign data={q.signData} />
                      </div>
                    ) : q.imageUrl ? (
                      <img src={q.imageUrl} alt={`Question ${q.id}`} className="max-w-full max-h-full object-contain" />
                    ) : (
                      <div className="text-gray-400 text-sm">無圖片</div>
                    )}
                  </div>

                  {/* Right: Content */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs font-bold rounded">
                        #{q.id}
                      </span>
                      {q.category && (
                        <span className="px-2 py-1 bg-blue-50 text-blue-600 text-xs font-bold rounded">
                          分類 {q.category}
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-gray-900 mb-4 whitespace-pre-wrap">
                      {q.question}
                    </h3>

                    {/* Options/Answer */}
                    <div className="space-y-2">
                        {/* Since the parser puts options into the question text usually, 
                            but for the car signs we generated, we put them in the text like (1)... (2)...
                            However, we also have the raw options in the original data if we passed them.
                            The parsed Question object might not have separate options array if parsed from string.
                            
                            Wait, in my previous edit to index.ts for carSigns, I generated the string format.
                            "（1）...（2）...（3）..."
                            
                            So the question text contains the options.
                            We just need to highlight the correct answer.
                        */}
                        <div className="p-4 bg-green-50 rounded-lg border border-green-100">
                            <div className="flex items-start gap-2">
                                <span className="flex-shrink-0 w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-bold mt-0.5">
                                    {q.answer}
                                </span>
                                <div className="text-green-900 font-medium">
                                    正確答案
                                </div>
                            </div>
                        </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          {filteredQuestions.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              沒有找到符合的題目
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
