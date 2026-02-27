import React, { useState } from 'react';
import { Upload, FileText, Loader, CheckCircle, AlertCircle } from 'lucide-react';
import { parsePdfToQuiz } from '../utils/pdfParser';
import { Question } from '../types';

interface UploadQuizProps {
  onUpload: (name: string, questions: Question[]) => void;
  onCancel: () => void;
}

export default function UploadQuiz({ onUpload, onCancel }: UploadQuizProps) {
  const [file, setFile] = useState<File | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [parsedCount, setParsedCount] = useState(0);
  const [skipParsing, setSkipParsing] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
      // Auto-fill subject name from filename if empty
      if (!subjectName) {
        const name = e.target.files[0].name.replace('.pdf', '');
        setSubjectName(name);
      }
    }
  };

  const handleProcess = async () => {
    if (!file || !subjectName) {
      setError('請選擇檔案並輸入科目名稱');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      if (skipParsing) {
        // Direct upload without parsing
        const dummyQuestion: Question = {
            id: 'PDF-1',
            question: `本測驗為直接上傳之 PDF 檔案：${file.name}\n\n請自行開啟原始檔案進行閱讀或練習。\n(此為佔位題目)`,
            answer: '1',
            options: ['已閱讀', '未閱讀', 'N/A', 'N/A'],
            type: 'choice',
            category: subjectName
        };
        
        setParsedCount(1);
        setSuccess(true);
        setTimeout(() => {
            onUpload(subjectName, [dummyQuestion]);
        }, 1500);
      } else {
        const result = await parsePdfToQuiz(file, subjectName);
        if (result.questions.length === 0) {
            throw new Error('無法從 PDF 中解析出題目。請確認 PDF 格式是否符合題庫標準（例如：（1） 1、 題目...）。');
        }
        setParsedCount(result.questions.length);
        setSuccess(true);
        
        // Delay slightly to show success state before closing/redirecting
        setTimeout(() => {
            onUpload(result.name, result.questions);
        }, 1500);
      }
      
    } catch (err: any) {
      console.error(err);
      setError(err.message || '處理檔案時發生錯誤');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-white rounded-3xl shadow-xl p-8 border border-gray-100">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Upload className="w-8 h-8 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">上傳 PDF 題庫</h2>
          <p className="text-gray-500 mt-2">
            上傳符合格式的 PDF 檔案，系統將自動解析並新增為測驗科目。
          </p>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              科目名稱
            </label>
            <input
              type="text"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="例如：交通法規進階"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              選擇 PDF 檔案
            </label>
            <div className="relative">
              <input
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className={`flex items-center justify-center gap-3 w-full px-4 py-8 border-2 border-dashed rounded-xl cursor-pointer transition-all ${
                  file ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-400 hover:bg-gray-50'
                }`}
              >
                {file ? (
                  <>
                    <FileText className="w-6 h-6 text-blue-600" />
                    <span className="text-blue-900 font-medium">{file.name}</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-gray-400" />
                    <span className="text-gray-500">點擊選擇檔案或拖曳至此</span>
                  </>
                )}
              </label>
            </div>
            
            <div className="mt-4 flex items-center gap-2">
                <input 
                    type="checkbox" 
                    id="skip-parsing"
                    checked={skipParsing}
                    onChange={(e) => setSkipParsing(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
                <label htmlFor="skip-parsing" className="text-sm text-gray-600">
                    不進行解析（直接建立題庫，僅作為記錄或自行閱讀用）
                </label>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 p-4 rounded-xl">
              <AlertCircle className="w-5 h-5" />
              <span className="text-sm font-medium">{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 text-green-600 bg-green-50 p-4 rounded-xl">
              <CheckCircle className="w-5 h-5" />
              <span className="text-sm font-medium">
                成功解析 {parsedCount} 題！正在建立題庫...
              </span>
            </div>
          )}

          <div className="flex gap-4 pt-4">
            <button
              onClick={onCancel}
              className="flex-1 py-3 text-gray-500 font-bold hover:bg-gray-100 rounded-xl transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleProcess}
              disabled={!file || !subjectName || isProcessing || success}
              className={`flex-1 py-3 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all ${
                !file || !subjectName || isProcessing || success
                  ? 'bg-gray-300 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200'
              }`}
            >
              {isProcessing ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  處理中...
                </>
              ) : success ? (
                '完成'
              ) : (
                '開始解析'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
