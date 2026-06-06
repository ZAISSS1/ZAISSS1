import React, { useEffect, useState } from 'react';
import { carRegulationsQuestions, mechChoiceQuestions, envKnowledgeQuestions, integritySafetyQuestions, allQuestions } from './data';
import Quiz from './components/Quiz';
import QuizList from './components/QuizList';
import Statistics from './components/Statistics';
import AdminPanel from './components/AdminPanel';
import { Car, Wrench, BookOpen, Trophy, RotateCcw, Leaf, Shield, PieChart, AlertCircle, Star, AlertTriangle, Printer, ArrowLeft, LogIn, LogOut, Zap, BarChart3, Target, Share2, Settings, Smile, Search, X, Sun, Moon } from 'lucide-react';
import { motion } from 'framer-motion';
import { getHistory, getLastSessionQuestions, saveLastSessionQuestions, resetEasyStatus, getRealTestOrder, saveRealTestResult, getRealTestHistory, resetRealTestProgress, markAsBoss, unmarkBoss, resetRealTestHistoryForTest, getEasyBankTestHistory, saveEasyBankTestResult, resetEasyBankTestHistoryForTest } from './utils/storage';
import { auth, googleProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged, db, doc, getDoc, setDoc, updateDoc, onSnapshot } from './firebase';

type View = 'home' | 'quiz' | 'quiz-list' | 'result' | 'stats' | 'export' | 'admin';

function AppContent({
  isDarkMode,
  setIsDarkMode,
  renderDarkModeToggle
}: any) {
  const [view, setView] = useState<View>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [user, setUser] = useState<any>(null);
  const [isProState, setIsProState] = useState<boolean>(false);
  const [showInAppBrowserWarning, setShowInAppBrowserWarning] = useState<boolean>(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState<boolean>(false);
  const isPro = isProState || user?.email === 'happybacknew33@gmail.com';

  useEffect(() => {
    const ua = navigator.userAgent || navigator.vendor || (window as any).opera;
    setIsInAppBrowser(/FBAN|FBAV|Instagram|Line|LINE|MicroMessenger|Dcard|Threads|TikTok/i.test(ua));
  }, []);

  // Handle redirect result for mobile login
  useEffect(() => {
    getRedirectResult(auth).then((result) => {
      if (result) {
        console.log("Redirect login successful", result.user);
      }
    }).catch((error) => {
      console.error("Redirect login failed", error);
      if (error.code !== 'auth/redirect-cancelled-by-user') {
        alert(`⚠️ 登入失敗 (${error.code || '未知錯誤'})\n\n建議您：\n1. 點擊右上角「在系統瀏覽器中開啟」\n2. 確保網路連線正常\n3. 嘗試使用 Chrome 或 Safari 瀏覽器`);
      }
    });
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          // Check if user document exists, if not create it
          const userRef = doc(db, 'users', currentUser.uid);
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            await setDoc(userRef, {
              uid: currentUser.uid,
              email: currentUser.email || '',
              displayName: currentUser.displayName || '',
              isPro: false,
              createdAt: new Date().toISOString()
            });
            
            // Notify admin about new registration
            fetch('/api/notify-registration', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                email: currentUser.email,
                displayName: currentUser.displayName
              })
            }).catch(err => console.error('Failed to notify registration:', err));
          }
          
          // Listen to user document for subscription changes
          const unsubscribeDoc = onSnapshot(userRef, async (doc) => {
            if (doc.exists()) {
              const data = doc.data();
              let currentIsPro = data.isPro === true;
              
              if (data.proUntil) {
                if (new Date(data.proUntil) > new Date()) {
                  currentIsPro = true;
                } else {
                  currentIsPro = false;
                }
              }
              setIsProState(currentIsPro);
            }
          });
          return () => unsubscribeDoc();
        } catch (error) {
          console.error("Error setting up user document:", error);
        }
      } else {
        setIsProState(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async (force: boolean = false) => {
    const ua = navigator.userAgent || navigator.vendor || (window as any).opera;
    const isInAppBrowser = /FBAN|FBAV|Instagram|Line|LINE|MicroMessenger|Dcard|Threads|TikTok/i.test(ua);

    if (isInAppBrowser && !force) {
      setShowInAppBrowserWarning(true);
      return;
    }

    try {
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      // Always use popup. Redirect causes endless loops on mobile browsers due to ITP blocking third-party cookies.
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error("Login failed", error);
      if (error.code === 'auth/popup-blocked') {
        alert('⚠️ 登入視窗被瀏覽器阻擋了！\n\n請允許本網站顯示「彈出式視窗」，或嘗試使用 Chrome / Safari 瀏覽器再次登入。');
      } else if (error.code === 'auth/cancelled-popup-request' || error.code === 'auth/popup-closed-by-user') {
        // 使用者自行關閉，不特別干擾
        console.log('User closed the popup');
      } else {
        alert(`⚠️ 登入失敗 (${error.code || '未知錯誤'})\n\n建議您：\n1. 點擊右上角「在系統瀏覽器中開啟」\n2. 確保網路連線正常\n3. 嘗試使用 Chrome 或 Safari 瀏覽器`);
      }
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  const handleSubscribe = async (days: number) => {
    if (!user) {
      handleLogin();
      return;
    }
    try {
      const res = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.uid, days })
      });
      const data = await res.json();
      if (data.url) {
        // Use window.location.href for reliable mobile and in-app browser redirection
        window.location.href = data.url;
      } else {
        console.error(data.error);
        alert("建立結帳失敗：" + data.error);
      }
    } catch (e) {
      console.error(e);
      alert("系統發生錯誤，請稍後再試。");
    }
  };

  useEffect(() => {
    const baseTitle = "2026 清潔隊/環保局招考線上測驗系統 | 全台最知名模擬考神器";
    switch (view) {
      case 'quiz':
        document.title = `測驗進行中 - ${baseTitle}`;
        break;
      case 'quiz-list':
        document.title = `題庫列表 - ${baseTitle}`;
        break;
      case 'stats':
        document.title = `測驗統計 - ${baseTitle}`;
        break;
      default:
        document.title = baseTitle;
    }
  }, [view]);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session_id');
    
    // Detect LINE In-App Browser and force hard redirect
    const isLineBrowser = navigator.userAgent.includes('Line') || navigator.userAgent.includes('LINE');
    if (isLineBrowser && !urlParams.has('openExternalBrowser')) {
      urlParams.set('openExternalBrowser', '1');
      window.location.href = `${window.location.pathname}?${urlParams.toString()}${window.location.hash}`;
      return;
    }

    // Auto-append openExternalBrowser=1 for LINE sharing (replaceState for copying)
    if (!urlParams.has('openExternalBrowser') && !sessionId && !urlParams.get('canceled')) {
      urlParams.set('openExternalBrowser', '1');
      const newUrl = `${window.location.pathname}?${urlParams.toString()}${window.location.hash}`;
      window.history.replaceState({}, document.title, newUrl);
    }

    if (sessionId) {
      // Verify payment
      fetch('/api/verify-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId })
      }).then(res => res.json()).then(data => {
        if (data.success) {
          alert("付款成功！專業版已開通。");
          // Remove query params but keep openExternalBrowser
          window.history.replaceState({}, document.title, `${window.location.pathname}?openExternalBrowser=1`);
        }
      });
    }
    if (urlParams.get('canceled')) {
      alert("付款已取消。");
      window.history.replaceState({}, document.title, `${window.location.pathname}?openExternalBrowser=1`);
    }
  }, []);

  const [selectedBank, setSelectedBank] = React.useState<string | null>(null);
  const [quizQuestions, setQuizQuestions] = React.useState<any[]>([]);
  const [exportQuestions, setExportQuestions] = React.useState<any[]>([]);
  const [exportTitle, setExportTitle] = React.useState('');
  const [score, setScore] = React.useState(0);
  const [wrongAnswers, setWrongAnswers] = React.useState<any[]>([]);

  const [showModeModal, setShowModeModal] = React.useState(false);
  const [showRealTestModal, setShowRealTestModal] = React.useState(false);
  const [showResetConfirm, setShowResetConfirm] = React.useState(false);
  const [pendingBank, setPendingBank] = React.useState<string | null>(null);
  const [currentQuizParams, setCurrentQuizParams] = React.useState<any>(null);
  const [realTestHistory, setRealTestHistory] = React.useState<any[]>([]);
  const [easyBankTestHistory, setEasyBankTestHistory] = React.useState<any[]>([]);
  const [selectedModeForChunks, setSelectedModeForChunks] = React.useState<'smart' | 'wrong' | 'numbers' | 'easy' | 'easy-bank' | null>(null);

  React.useEffect(() => {
    if (showRealTestModal) {
      setRealTestHistory(getRealTestHistory());
    }
  }, [showRealTestModal, view]);

  React.useEffect(() => {
    if (showModeModal && pendingBank === 'easy-bank') {
      setEasyBankTestHistory(getEasyBankTestHistory());
    }
  }, [showModeModal, pendingBank, view]);

  const handleBankSelect = (bank: string) => {
    setPendingBank(bank);
    if (bank === 'easy-bank') {
      setSelectedModeForChunks('easy-bank');
    } else if (bank === 'brainless-bank') {
      setSelectedModeForChunks('brainless-bank' as any);
    } else {
      setSelectedModeForChunks(null);
    }
    setShowModeModal(true);
  };

  const getChunkCount = (bank: string, mode: 'smart' | 'wrong' | 'numbers' | 'easy' | 'easy-bank' | 'brainless-bank') => {
      let questions: any[] = [];
      if (bank === 'car') questions = [...carRegulationsQuestions];
      else if (bank === 'mech-choice') questions = [...mechChoiceQuestions];
      else if (bank === 'env') questions = [...envKnowledgeQuestions];
      else if (bank === 'integrity') questions = [...integritySafetyQuestions];
      else if (bank === 'all') questions = [...allQuestions];
      else if (bank === 'easy-bank') {
          questions = allQuestions.filter(q => currentHistory[q.id]?.isEasy && !currentHistory[q.id]?.isBrainless);
          return Math.ceil(questions.length / 50);
      }
      else if (bank === 'brainless-bank') {
          questions = allQuestions.filter(q => currentHistory[q.id]?.isBrainless);
          return Math.ceil(questions.length / 50);
      }
      
      if (mode === 'smart') {
          // all questions in bank
      } else if (mode === 'wrong') {
          questions = questions.filter(q => currentHistory[q.id]?.incorrect > 0);
      } else if (mode === 'easy') {
          questions = questions.filter(q => currentHistory[q.id]?.isEasy);
      } else if (mode === 'numbers') {
          const keywords = ['天', '月', '年', '罰', '元', '幣', '公里', '公尺', '公分'];
          questions = questions.filter(q => {
              return keywords.some(k => q.question.includes(k) || q.description?.includes(k));
          });
      }
      return Math.ceil(questions.length / 50);
  };

  const handleResetEasy = () => {
    if (!currentQuizParams) return;
    
    const { bank, count, mode, viewMode } = currentQuizParams;
    let targetQuestions: any[] = [];
    
    if (bank === 'car') targetQuestions = [...carRegulationsQuestions];
    else if (bank === 'mech-choice') targetQuestions = [...mechChoiceQuestions];
    else if (bank === 'env') targetQuestions = [...envKnowledgeQuestions];
    else if (bank === 'integrity') targetQuestions = [...integritySafetyQuestions];
    else if (bank === 'all') targetQuestions = [...allQuestions];
    
    if (targetQuestions.length > 0) {
        const ids = targetQuestions.map(q => q.id);
        resetEasyStatus(ids);
        
        // Restart quiz
        startQuiz(bank, count, mode, viewMode);
        alert('已重置所有題目！');
    }
  };

  const startQuiz = (bank: string, count: number = 20, mode: 'random' | 'unanswered' | 'wrong' | 'numbers' | 'all' | 'smart' | 'easy' = 'random', viewMode: 'card' | 'list' = 'card', testIndex: number = -1) => {
    setCurrentQuizParams({ bank, count, mode, viewMode, testIndex });
    const history = getHistory();
    let questions: any[] = [];
    
    if (bank === 'car') questions = [...carRegulationsQuestions];
    else if (bank === 'mech-choice') questions = [...mechChoiceQuestions];
    else if (bank === 'env') questions = [...envKnowledgeQuestions];
    else if (bank === 'integrity') questions = [...integritySafetyQuestions];
    else if (bank === 'hard') {
        const allQs = [...allQuestions];
        questions = allQs.filter(q => {
            const stat = history[q.id];
            return stat && stat.isHard;
        });
    }
    else if (bank === 'wrong') {
        const allQs = [...allQuestions];
        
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
        questions = [...allQuestions];
    }
    else if (bank === 'real-test') {
        const order = getRealTestOrder(allQuestions.map(q => q.id));
        const totalTests = Math.ceil(order.length / 50);
        if (count > totalTests) {
            const allQs = [...allQuestions];
            let hardQs = allQs.filter(q => {
                const stat = history[q.id];
                return stat && stat.isHard && !stat.isBrainless;
            });
            
            const hardTestCount = Math.max(1, Math.ceil(hardQs.length / 50));
            
            const sortById = (a: any, b: any) => {
                const [prefixA, numA] = a.id.split('_');
                const [prefixB, numB] = b.id.split('_');
                if (prefixA !== prefixB) return prefixA.localeCompare(prefixB);
                return parseInt(numA) - parseInt(numB);
            };
            
            if (count > totalTests + hardTestCount) {
                let bossQs = allQs.filter(q => {
                    const stat = history[q.id];
                    return stat && stat.isBoss && !stat.isBrainless;
                });
                
                bossQs.sort(sortById);

                const subIndex = count - totalTests - hardTestCount - 1;
                questions = bossQs.slice(subIndex * 50, (subIndex + 1) * 50);
            } else {
                hardQs.sort(sortById);

                const subIndex = count - totalTests - 1;
                questions = hardQs.slice(subIndex * 50, (subIndex + 1) * 50);
            }
        } else if (count === 0) {
            // Combined test for 1~35
            const setIds = order.slice(0, 35 * 50).filter(id => !history[id]?.isEasy && !history[id]?.isBrainless);
            const idMap = new Map(allQuestions.map(q => [q.id, q]));
            let realTestQuestions = setIds.map(id => idMap.get(id)).filter(Boolean);
            
            realTestQuestions.sort((a, b) => {
                const statA = history[a.id];
                const statB = history[b.id];
                
                const aHard = statA?.isHard ? 1 : 0;
                const bHard = statB?.isHard ? 1 : 0;
                
                if (aHard !== bHard) {
                    return bHard - aHard; // Hard questions first
                }
                
                const aIncorrect = statA?.incorrect || 0;
                const bIncorrect = statB?.incorrect || 0;
                
                return bIncorrect - aIncorrect; // Then by most incorrect
            });
            
            questions = realTestQuestions;
        } else {
            const setIndex = count - 1; // count is 1-35
            const startIndex = setIndex * 50;
            const endIndex = Math.min(startIndex + 50, order.length);
            const setIds = order.slice(startIndex, endIndex).filter(id => !history[id]?.isEasy && !history[id]?.isBrainless);
            
            const idMap = new Map(allQuestions.map(q => [q.id, q]));
            let realTestQuestions = setIds.map(id => idMap.get(id)).filter(Boolean);
            
            realTestQuestions.sort((a, b) => {
                const statA = history[a.id];
                const statB = history[b.id];
                
                const aHard = statA?.isHard ? 1 : 0;
                const bHard = statB?.isHard ? 1 : 0;
                
                if (aHard !== bHard) {
                    return bHard - aHard; // Hard questions first
                }
                
                const aIncorrect = statA?.incorrect || 0;
                const bIncorrect = statB?.incorrect || 0;
                
                return bIncorrect - aIncorrect; // Then by most incorrect
            });
            
            questions = realTestQuestions;
        }
    }
    else if (bank === 'easy-bank') {
        questions = allQuestions.filter(q => history[q.id]?.isEasy && !history[q.id]?.isBrainless);
        if (mode === 'easy-bank-wrong' as any) {
            questions = questions.filter(q => history[q.id]?.incorrect > 0);
            questions.sort((a, b) => {
                const statA = history[a.id];
                const statB = history[b.id];
                const aIncorrect = statA?.incorrect || 0;
                const bIncorrect = statB?.incorrect || 0;
                return bIncorrect - aIncorrect;
            });
            const chunkCount = Math.ceil(allQuestions.filter(q => history[q.id]?.isEasy && !history[q.id]?.isBrainless).length / 50);
            if (testIndex >= chunkCount) {
                const wrongIndex = testIndex - chunkCount;
                questions = questions.slice(wrongIndex * 50, (wrongIndex + 1) * 50);
            }
        } else {
            if (testIndex >= 0) {
                questions = questions.slice(testIndex * 50, (testIndex + 1) * 50);
            }
        }
    }
    else if (bank === 'brainless-bank') {
        questions = allQuestions.filter(q => history[q.id]?.isBrainless);
        if (testIndex >= 0) {
            questions = questions.slice(testIndex * 50, (testIndex + 1) * 50);
        }
    }

    if (testIndex >= 0) {
        if (mode === 'smart') {
            // Use static order for non-repeating tests
            questions = questions.slice(testIndex * 50, (testIndex + 1) * 50);
        } else if (mode === 'wrong') {
            questions = questions.filter(q => history[q.id]?.incorrect > 0);
            questions.sort((a, b) => {
                const statA = history[a.id];
                const statB = history[b.id];
                return statB.incorrect - statA.incorrect;
            });
            questions = questions.slice(testIndex * 50, (testIndex + 1) * 50);
        } else if (mode === 'easy') {
            questions = questions.filter(q => history[q.id]?.isEasy);
            questions = questions.slice(testIndex * 50, (testIndex + 1) * 50);
        } else if (mode === 'numbers') {
            const keywords = ['天', '月', '年', '罰', '元', '幣', '公里', '公尺', '公分'];
            questions = questions.filter(q => {
                return keywords.some(k => q.question.includes(k) || q.description?.includes(k));
            });
            questions = questions.slice(testIndex * 50, (testIndex + 1) * 50);
        }
    } else {
        // Filter based on mode
        if (bank !== 'wrong' && bank !== 'hard' && bank !== 'real-test') {
            
            if (mode === 'easy') {
                questions = questions.filter(q => history[q.id]?.isEasy);
                if (questions.length === 0) {
                    alert('此題庫中沒有標記為簡單的題目。');
                    return;
                }
                if (count > 0) questions = questions.sort(() => Math.random() - 0.5).slice(0, count);
                else questions = questions.sort(() => Math.random() - 0.5);
            } else {
                // Filter out questions marked as "Easy" (simple, skip)
                const nonEasyQuestions = questions.filter(q => !history[q.id]?.isEasy);
                
                if (mode === 'smart') {
                    // In smart mode (Non-repeating), strictly exclude Easy questions
                    questions = nonEasyQuestions;
                } else {
                    // For other modes, try to filter easy, but ensure count if needed
                    if (count === -1) {
                        // Keep all questions, including easy ones (for modes other than smart)
                    } else if (count > 0 && nonEasyQuestions.length < count && questions.length >= count) {
                        // If filtering Easy questions results in too few questions, 
                        // we keep the Easy questions to meet the requested count.
                    } else {
                        questions = nonEasyQuestions;
                    }
                }

                if (mode === 'smart') {
                // Smart mode: Prioritize Hard, then Unanswered/Oldest
                // 1. Split into Priority (Hard) and Normal
                const priorityQuestions: any[] = [];
                const normalQuestions: any[] = [];
                
                questions.forEach(q => {
                    const stat = history[q.id];
                    if (stat && stat.isHard) {
                        priorityQuestions.push(q);
                    } else {
                        normalQuestions.push(q);
                    }
                });
                
                // 2. Sort both lists by lastAttempt (Oldest/Unanswered first)
                const sortByTime = (a: any, b: any) => {
                    const lastA = history[a.id]?.lastAttempt || 0;
                    const lastB = history[b.id]?.lastAttempt || 0;
                    return lastA - lastB;
                };
                
                priorityQuestions.sort(sortByTime);
                normalQuestions.sort(sortByTime);
                
                // 3. Select questions
                let selected: any[] = [];
                if (count > 0) {
                    // Take from priority first
                    const takePriority = priorityQuestions.slice(0, count);
                    selected = [...takePriority];
                    
                    // Fill rest from normal
                    if (selected.length < count) {
                        const remaining = count - selected.length;
                        const takeNormal = normalQuestions.slice(0, remaining);
                        selected = [...selected, ...takeNormal];
                    }
                } else {
                    // All questions
                    selected = [...priorityQuestions, ...normalQuestions];
                }
                
                // 4. Final Ordering: Priority Group first, then Normal Group
                // Shuffle within groups to avoid static order
                const finalPriority = selected.filter(q => {
                    const stat = history[q.id];
                    return stat && stat.isHard;
                });
                const finalNormal = selected.filter(q => {
                    const stat = history[q.id];
                    return !(stat && stat.isHard);
                });
                
                finalPriority.sort(() => Math.random() - 0.5);
                finalNormal.sort(() => Math.random() - 0.5);
                
                questions = [...finalPriority, ...finalNormal];
                
            } else if (mode === 'unanswered') {
                questions = questions.filter(q => !history[q.id]);
                if (questions.length === 0) {
                    alert('恭喜！此題庫所有題目皆已練習完畢。');
                    return;
                }
                // Shuffle
                if (count > 0) questions = questions.sort(() => Math.random() - 0.5).slice(0, count);
                else questions = questions.sort(() => Math.random() - 0.5);
                
            } else if (mode === 'wrong') {
                questions = questions.filter(q => {
                    const stat = history[q.id];
                    return stat && stat.incorrect > 0;
                });
                if (questions.length === 0) {
                    alert('太棒了！此題庫目前沒有錯題記錄。');
                    return;
                }
                // Sort by incorrect count descending
                questions.sort((a, b) => {
                    const statA = history[a.id];
                    const statB = history[b.id];
                    return statB.incorrect - statA.incorrect;
                });
                // Slice
                if (count > 0) questions = questions.slice(0, count);
                
            } else if (mode === 'numbers') {
                const keywords = ['天', '月', '年', '罰', '元', '幣', '公里', '公尺', '公分'];
                questions = questions.filter(q => {
                    return keywords.some(k => q.question.includes(k) || q.description?.includes(k));
                });
                 if (questions.length === 0) {
                    alert('此題庫中沒有找到相關的數字/罰則題目。');
                    return;
                }
                // Shuffle
                if (count > 0) questions = questions.sort(() => Math.random() - 0.5).slice(0, count);
                else questions = questions.sort(() => Math.random() - 0.5);
                
            } else if (bank === 'all') {
                 // Legacy 'random' mode for 'all' bank (uses Last Session logic)
                 const lastSessionIds = getLastSessionQuestions('all');
                 const availableQuestions = questions.filter(q => !lastSessionIds.includes(q.id));
                 
                 if (availableQuestions.length >= count) {
                     questions = availableQuestions.sort(() => Math.random() - 0.5).slice(0, count);
                 } else {
                     const remainingCount = count - availableQuestions.length;
                     const oldQuestions = questions.filter(q => lastSessionIds.includes(q.id));
                     questions = [
                         ...availableQuestions,
                         ...oldQuestions.sort(() => Math.random() - 0.5).slice(0, remainingCount)
                     ].sort(() => Math.random() - 0.5);
                 }
                 saveLastSessionQuestions('all', questions.map(q => q.id));
                 
            } else {
                // Standard random for single bank
                if (count > 0) {
                    questions = questions.sort(() => Math.random() - 0.5).slice(0, count);
                } else {
                    questions = questions.sort(() => Math.random() - 0.5);
                }
            }
            } // Close the else block for mode === 'easy'
        } else if (bank === 'hard' || bank === 'wrong') {
            // For 'hard' or 'wrong' modes
            // We also try to avoid repetition if possible, but usually these pools are smaller
            // so we might just shuffle. But user asked for "not same as last time".
            
            const lastSessionIds = getLastSessionQuestions(bank);
            // If pool is large enough, filter.
            // If pool is small (e.g. < 2x count), we might run out.
            // Let's try to filter first.
            
            let availableQuestions = questions.filter(q => !lastSessionIds.includes(q.id));
            
            // If we have 0 available (all used last time), reset and use all
            if (availableQuestions.length === 0) {
                availableQuestions = [...questions];
            }
            
            // If we requested specific count (like 50 for wrong), try to fill
            if (count > 0) {
                 if (availableQuestions.length >= count) {
                     questions = availableQuestions.sort(() => Math.random() - 0.5).slice(0, count);
                 } else {
                     // Need to fill from previously used
                     const remainingCount = count - availableQuestions.length;
                     const usedQuestions = questions.filter(q => lastSessionIds.includes(q.id));
                     questions = [
                         ...availableQuestions,
                         ...usedQuestions.sort(() => Math.random() - 0.5).slice(0, remainingCount)
                     ].sort(() => Math.random() - 0.5);
                 }
            } else {
                // If count is -1 (all), we just show all, order randomized. 
                // "Not same as last time" doesn't apply well to "Show All", except maybe order.
                // But if user has 100 favorites and wants to see them, they see all.
                // If they have 50 wrong and want 50, they see all.
                // So this mainly applies when Total Available > Requested Count.
                questions = questions.sort(() => Math.random() - 0.5);
            }
            
            saveLastSessionQuestions(bank, questions.map(q => q.id));
        }
    }

    if (questions.length === 0) {
        if (bank === 'wrong') {
            alert('目前沒有答錯的題目記錄！太棒了！');
        } else if (bank === 'hard') {
            alert('目前沒有加入常錯題庫的題目。');
        } else {
            alert('沒有符合條件的題目。');
        }
        return;
    }

    if (!isPro && questions.length > 5) {
        questions = questions.slice(0, 5);
        alert('您目前為免費版，僅提供前 5 題試測。\n升級專業版即可解鎖完整題庫與所有功能！');
    }

    setQuizQuestions(questions);
    setSelectedBank(bank);
    setView(viewMode === 'list' ? 'quiz-list' : 'quiz');
    setShowModeModal(false);
    setShowRealTestModal(false);
  };

  const handleFinish = (finalScore: number, wrong: any[]) => {
    setScore(finalScore);
    setWrongAnswers(wrong);
    
    if (currentQuizParams?.bank === 'real-test') {
      saveRealTestResult(currentQuizParams.count, finalScore, quizQuestions.length);
      setRealTestHistory(getRealTestHistory());
      
      const history = getHistory();
      const order = getRealTestOrder(allQuestions.map(q => q.id));
      const totalTests = Math.ceil(order.length / 50);
      const allQuestionIds = new Set(allQuestions.map(q => q.id));
      const hardQuestionIds = new Set(Object.keys(history).filter(id => history[id].isHard && !history[id].isBrainless && allQuestionIds.has(id)));
      const hardTestCount = Math.max(1, Math.ceil(hardQuestionIds.size / 50));

      if (currentQuizParams.count > totalTests && currentQuizParams.count <= totalTests + hardTestCount) {
        // Hard test (36)
        if (wrong.length > 0) {
          markAsBoss(wrong.map(q => q.id));
        }
      } else if (currentQuizParams.count > totalTests + hardTestCount) {
        // Boss test (37)
        if (wrong.length > 0) {
          markAsBoss(wrong.map(q => q.id));
        }
      }
    } else if (currentQuizParams?.bank === 'easy-bank') {
      saveEasyBankTestResult(currentQuizParams.testIndex, finalScore, quizQuestions.length);
      setEasyBankTestHistory(getEasyBankTestHistory());
    }
    
    setView('result');
  };

  const handleExport = (type: 'hard' | 'wrong') => {
    let questions: any[] = [];
    let title = '';

    if (type === 'hard') {
      questions = allQuestions.filter(q => currentHistory[q.id]?.isHard);
      title = '常錯題庫';
    } else if (type === 'wrong') {
      questions = allQuestions.filter(q => currentHistory[q.id]?.incorrect > 0);
      title = '錯題複習';
    }

    if (questions.length === 0) {
      alert('目前沒有相關題目可供匯出。');
      return;
    }

    setExportQuestions(questions);
    setExportTitle(title);
    setView('export');
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?openExternalBrowser=1`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      alert('已複製專屬分享連結！\n您可以直接貼到 LINE 群組，朋友點開會自動使用外部瀏覽器。');
    } catch (err) {
      console.error('Failed to copy: ', err);
      alert('複製失敗，請手動複製網址分享。');
    }
  };

  const currentHistory = React.useMemo(() => getHistory(), [view, showModeModal, showRealTestModal]);
  const easyQuestionsCount = React.useMemo(() => allQuestions.filter(q => currentHistory[q.id]?.isEasy && !currentHistory[q.id]?.isBrainless).length, [currentHistory]);
  const brainlessQuestionsCount = React.useMemo(() => allQuestions.filter(q => currentHistory[q.id]?.isBrainless).length, [currentHistory]);
  const nonEasyQuestionsCount = allQuestions.length - easyQuestionsCount - brainlessQuestionsCount;

  const searchResults = React.useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.trim().toLowerCase();
    return allQuestions.filter(q => 
      q.question.toLowerCase().includes(query) || 
      (q.description && q.description.toLowerCase().includes(query))
    ).slice(0, 20);
  }, [searchQuery]);

  const getQuestionLocation = (questionId: string) => {
    let bankName = '';
    let questionsInBank: any[] = [];
    
    if (carRegulationsQuestions.some(q => q.id === questionId)) {
        bankName = '汽車法規';
        questionsInBank = carRegulationsQuestions;
    } else if (mechChoiceQuestions.some(q => q.id === questionId)) {
        bankName = '機械常識';
        questionsInBank = mechChoiceQuestions;
    } else if (envKnowledgeQuestions.some(q => q.id === questionId)) {
        bankName = '環保常識';
        questionsInBank = envKnowledgeQuestions;
    } else if (integritySafetyQuestions.some(q => q.id === questionId)) {
        bankName = '廉政及職業安全衛生';
        questionsInBank = integritySafetyQuestions;
    }
    
    if (!bankName) return null;
    
    const index = questionsInBank.findIndex(q => q.id === questionId);
    const testChunk = Math.floor(index / 50) + 1;
    const questionNumber = (index % 50) + 1;
    
    return { bankName, testChunk, questionNumber };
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

  if (view === 'quiz-list') {
    return (
      <QuizList 
        questions={quizQuestions} 
        onFinish={handleFinish} 
        onExit={() => setView('home')} 
        onResetAll={isPro && currentQuizParams?.mode === 'smart' ? handleResetEasy : undefined}
      />
    );
  }

  if (view === 'stats') {
    return <Statistics onBack={() => setView('home')} />;
  }

  if (view === 'admin' && user?.email === 'happybacknew33@gmail.com') {
    return <AdminPanel onExit={() => setView('home')} />;
  }

  if (view === 'export') {
    return (
      <div className="min-h-screen bg-white p-8 print:p-0">
        <div className="max-w-4xl mx-auto print:max-w-none">
          <div className="flex justify-between items-center mb-8 print:hidden">
            <button 
              onClick={() => setView('home')}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 font-medium px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              返回首頁
            </button>
            <button 
              onClick={() => window.print()}
              className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-700 transition-colors shadow-sm"
            >
              <Printer className="w-5 h-5" />
              列印 / 另存 PDF
            </button>
          </div>

          <div className="text-center mb-8 border-b pb-6 print:mb-6 print:pb-4">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{exportTitle}</h1>
            <p className="text-gray-500 print:text-gray-600">共 {exportQuestions.length} 題</p>
          </div>

          <div className="space-y-6 print:space-y-4">
            {exportQuestions.map((q, i) => (
              <div key={i} className="break-inside-avoid border-b border-gray-100 pb-6 last:border-0 print:pb-4">
                <div className="flex gap-2 mb-2">
                  <span className="font-bold text-gray-400 w-8">{i + 1}.</span>
                  <div className="flex-1">
                    <p className="text-lg font-medium text-gray-900 mb-3 leading-relaxed">
                      {q.question}
                    </p>
                    {q.imageUrl && (
                      <img src={q.imageUrl} alt="題目圖片" className="max-w-xs max-h-48 object-contain mb-3 rounded border border-gray-200" />
                    )}
                    <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg inline-block print:bg-transparent print:p-0 print:font-bold">
                      <span className="text-gray-500 mr-2">正確答案:</span>
                      <span className="text-green-700 font-bold text-lg">{q.answer}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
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
            {Math.round((score / quizQuestions.length) * 100)} <span className="text-2xl text-gray-400 font-medium">分</span>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-green-50 p-4 rounded-2xl">
              <div className="text-green-600 font-bold text-xl">{score}</div>
              <div className="text-green-800 text-sm">答對題數</div>
            </div>
            <div className="bg-red-50 p-4 rounded-2xl">
              <div className="text-red-600 font-bold text-xl">{quizQuestions.length - score}</div>
              <div className="text-red-800 text-sm">答錯題數</div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {currentQuizParams?.bank === 'real-test' && (
              <>
                <button 
                  onClick={() => {
                    startQuiz('real-test', currentQuizParams.count, 'random', 'list');
                  }}
                  className="w-full py-4 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-all flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-5 h-5" />
                  重新測驗
                </button>
                <button 
                  onClick={() => {
                    setView('home');
                    setShowRealTestModal(true);
                    setTimeout(() => {
                      const el = document.getElementById(`real-test-btn-${currentQuizParams.count}`);
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }
                    }, 100);
                  }}
                  className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                >
                  <Target className="w-5 h-5" />
                  回到實戰測驗目錄
                </button>
              </>
            )}
            {currentQuizParams?.bank === 'easy-bank' && (
              <>
                <button 
                  onClick={() => {
                    startQuiz('easy-bank', -1, currentQuizParams.mode, 'list', currentQuizParams.testIndex);
                  }}
                  className="w-full py-4 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-all flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-5 h-5" />
                  重新測驗
                </button>
                <button 
                  onClick={() => {
                    setView('home');
                    setPendingBank('easy-bank');
                    setSelectedModeForChunks('easy-bank');
                    setShowModeModal(true);
                    setTimeout(() => {
                      const el = document.getElementById(`easy-bank-btn-${currentQuizParams.testIndex}`);
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }
                    }, 100);
                  }}
                  className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                >
                  <Target className="w-5 h-5" />
                  回到簡單題型目錄
                </button>
              </>
            )}
            {currentQuizParams?.bank === 'brainless-bank' && (
              <>
                <button 
                  onClick={() => {
                    startQuiz('brainless-bank', -1, currentQuizParams.mode, 'list', currentQuizParams.testIndex);
                  }}
                  className="w-full py-4 bg-orange-600 text-white rounded-xl font-bold hover:bg-orange-700 transition-all flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-5 h-5" />
                  重新測驗
                </button>
                <button 
                  onClick={() => {
                    setView('home');
                    setPendingBank('brainless-bank');
                    setSelectedModeForChunks('brainless-bank' as any);
                    setShowModeModal(true);
                    setTimeout(() => {
                      const el = document.getElementById(`brainless-bank-btn-${currentQuizParams.testIndex}`);
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }
                    }, 100);
                  }}
                  className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                >
                  <Target className="w-5 h-5" />
                  回到無腦題型目錄
                </button>
              </>
            )}
            <button 
              onClick={() => setView('home')}
              className="w-full py-4 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition-all flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-5 h-5" />
              返回首頁
            </button>
          </div>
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
                                {q.bank && <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded font-medium">{q.bank}</span>}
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
      {isInAppBrowser && (
        <div className="max-w-4xl mx-auto mb-4 bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-start gap-3 shadow-sm">
          <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-bold text-yellow-800 mb-1">您目前使用的是 LINE 或 FB 內建瀏覽器</h4>
            <p className="text-xs text-yellow-700 mb-2">這可能會導致無法登入或付費失敗。建議您點擊右上角「⋮」選擇「以預設瀏覽器開啟」。</p>
            <button 
              onClick={() => setShowInAppBrowserWarning(true)}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 underline"
            >
              查看 LINE 一勞永逸設定教學
            </button>
          </div>
        </div>
      )}
      <div className="max-w-4xl mx-auto">
        <header className="mb-8 md:mb-12 relative">
          <div className="flex justify-end items-center gap-2 mb-4 md:mb-8">
            <button
              onClick={handleShare}
              className="flex items-center gap-1 p-2 md:px-4 md:py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors font-medium text-sm"
              title="複製分享連結"
            >
              <Share2 className="w-5 h-5 md:w-5 md:h-5" />
              <span className="hidden md:inline-block">分享</span>
            </button>
            {user ? (
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-600 truncate max-w-[100px] sm:max-w-[200px]">
                  {user.displayName} {isPro && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full ml-1">PRO</span>}
                </span>
                {user.email === 'happybacknew33@gmail.com' && (
                  <button
                    onClick={() => setView('admin')}
                    className="p-2 md:p-3 text-gray-500 hover:text-purple-600 hover:bg-purple-50 rounded-full transition-colors"
                    title="後台管理"
                  >
                    <Settings className="w-5 h-5 md:w-6 md:h-6" />
                  </button>
                )}
                <button
                  onClick={handleLogout}
                  className="p-2 md:p-3 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                  title="登出"
                >
                  <LogOut className="w-5 h-5 md:w-6 md:h-6" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleLogin}
                className="flex items-center gap-1 p-2 md:px-4 md:py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors font-medium text-sm"
                title="登入"
              >
                <LogIn className="w-5 h-5 md:w-5 md:h-5" />
                <span className="hidden md:inline-block">登入</span>
              </button>
            )}
            <button
              onClick={() => setView('stats')}
              className="p-2 md:p-3 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
              title="測驗統計"
            >
              <PieChart className="w-5 h-5 md:w-6 md:h-6" />
            </button>
          </div>
          <div className="text-center">
            <h1 className="text-2xl md:text-4xl font-black text-gray-900 mb-2 md:mb-4 tracking-tight">
              全台最知名 <span className="text-blue-600">清潔隊 / 環保局</span> 線上測驗系統
            </h1>
            <p className="text-gray-500 text-sm md:text-lg max-w-2xl mx-auto">
              準備 2026 招考必備！收錄最新汽車法規、機械常識、環保常識等完整題庫，幫助您輕鬆高分上榜。
            </p>
            <div className="mt-6">
              <button 
                onClick={() => setShowInAppBrowserWarning(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-50 text-yellow-700 rounded-full text-sm font-bold hover:bg-yellow-100 transition-colors border border-yellow-200 shadow-sm"
              >
                <AlertCircle className="w-4 h-4" />
                常見問題：LINE 無法登入怎麼辦？
              </button>
            </div>
            
            <div className="mt-8 max-w-2xl mx-auto relative">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="搜尋題目關鍵字，例如：罰鍰、標誌..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="block w-full pl-11 pr-4 py-4 bg-white border border-gray-200 rounded-2xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              
              {searchQuery.trim() && (
                <div className="absolute z-50 w-full mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 max-h-[60vh] overflow-y-auto text-left">
                  {searchResults.length > 0 ? (
                    <div className="p-2">
                      <div className="px-3 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider">
                        搜尋結果 ({searchResults.length}{searchResults.length === 20 ? '+' : ''})
                      </div>
                      {searchResults.map(q => {
                        const loc = getQuestionLocation(q.id);
                        return (
                          <div key={q.id} className="p-3 hover:bg-gray-50 rounded-xl transition-colors border-b border-gray-50 last:border-0">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded font-medium">
                                {q.id}
                              </span>
                              {loc ? (
                                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded font-medium">
                                  {loc.bankName} - 測驗 {loc.testChunk} - 第 {loc.questionNumber} 題
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs rounded font-medium">
                                  題庫位置未知
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-900 font-medium mb-1 line-clamp-2">{q.question}</p>
                            <p className="text-xs text-green-600 font-bold">答案：{q.answer}</p>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-gray-500">
                      找不到包含「{searchQuery}」的題目
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
          <Card 
            title="汽車法規" 
            count={carRegulationsQuestions.length} 
            subtitle={`共${carRegulationsQuestions.length}題 共${Math.ceil(carRegulationsQuestions.length / 50)}份試卷 每份50題`}
            icon={<Car className="w-6 h-6" />}
            onClick={() => handleBankSelect('car')}
            color="bg-blue-500"
          />
          <Card 
            title="機械常識" 
            count={mechChoiceQuestions.length} 
            subtitle={`共${mechChoiceQuestions.length}題 共${Math.ceil(mechChoiceQuestions.length / 50)}份試卷 每份50題`}
            icon={<Wrench className="w-6 h-6" />}
            onClick={() => handleBankSelect('mech-choice')}
            color="bg-orange-500"
          />
          <Card 
            title="環保常識" 
            count={envKnowledgeQuestions.length} 
            subtitle={`共${envKnowledgeQuestions.length}題 共${Math.ceil(envKnowledgeQuestions.length / 50)}份試卷 每份50題`}
            icon={<Leaf className="w-6 h-6" />}
            onClick={() => handleBankSelect('env')}
            color="bg-emerald-500"
          />
          <Card 
            title="廉政及職業安全衛生" 
            count={integritySafetyQuestions.length} 
            subtitle={`共${integritySafetyQuestions.length}題 共${Math.ceil(integritySafetyQuestions.length / 50)}份試卷 每份50題`}
            icon={<Shield className="w-6 h-6" />}
            onClick={() => handleBankSelect('integrity')}
            color="bg-indigo-500"
          />

          <div className="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100 opacity-70 flex flex-col md:flex-row items-start md:items-center gap-3 md:gap-4 col-span-2 lg:col-span-1">
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
              <Car className="w-5 h-5 md:w-6 md:h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-1">汽車標誌</h3>
              <p className="text-xs md:text-sm text-gray-500">由於汽車標誌過於簡單，不提供測驗題庫。</p>
            </div>
          </div>

          <Card 
            title="簡單題型題庫" 
            count={easyQuestionsCount} 
            subtitle={`共${easyQuestionsCount}題 共${Math.ceil(easyQuestionsCount / 50)}份試卷 每份50題`}
            icon={<Smile className="w-6 h-6" />}
            onClick={() => {
                setPendingBank('easy-bank');
                setSelectedModeForChunks('easy-bank' as any);
                setShowModeModal(true);
            }}
            color="bg-green-500"
          />

          <Card 
            title="無腦題型題庫" 
            count={brainlessQuestionsCount} 
            subtitle={`共${brainlessQuestionsCount}題 共${Math.ceil(brainlessQuestionsCount / 50)}份試卷 每份50題`}
            icon={<Zap className="w-6 h-6" />}
            onClick={() => {
                setPendingBank('brainless-bank');
                setSelectedModeForChunks('brainless-bank' as any);
                setShowModeModal(true);
            }}
            color="bg-orange-500"
          />

          <Card 
            title="實戰測驗" 
            count={nonEasyQuestionsCount} 
            subtitle={`共${nonEasyQuestionsCount}題 共${Math.ceil(allQuestions.length / 50)}份試卷 每份50題`}
            icon={<Trophy className="w-6 h-6 animate-bounce" />}
            onClick={() => setShowRealTestModal(true)}
            color="bg-pink-500"
          />
        </div>

        {/* Features Section */}
        <div className="mt-16 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-3xl p-8 md:p-12 shadow-sm border border-blue-100">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">為什麼選擇全台最知名的清潔隊測驗網站？</h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              死背題庫、買紙本文件已經過時了！透過智慧化線上模擬考系統，讓您準備環保局招考事半功倍。
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            <div className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mb-4">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">比看紙本題庫更有效率</h3>
              <p className="text-gray-500 leading-relaxed">
                拋棄厚重的題庫書！隨時隨地用手機或電腦刷題，系統自動幫您對答案，準備清潔隊招考省下大量時間。
              </p>
            </div>
            <div className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">精準掌握環保局模擬考準確率</h3>
              <p className="text-gray-500 leading-relaxed">
                後台自動統計您的測驗數據，精準分析環保常識、交通法規等各科目的強弱項，讓您知道哪裡還需要加強。
              </p>
            </div>
            <div className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-pink-100 text-pink-600 rounded-xl flex items-center justify-center mb-4">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">針對常錯考古題反覆練</h3>
              <p className="text-gray-500 leading-relaxed">
                系統會自動記錄您的錯題，您可以隨時針對「常錯題目」或「屢錯題目」進行專項測驗，徹底攻克盲點，提升垃圾車司機與清潔隊員錄取率。
              </p>
            </div>
          </div>
        </div>

        <div className="mt-16 mb-8">
          <h2 className="text-2xl font-bold text-center mb-2 text-gray-900">升級專業版，解鎖無限可能</h2>
          <p className="text-center text-gray-500 mb-8">針對台灣考試特性設計，提供最有效率的衝刺方案</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col items-center text-center relative overflow-hidden">
              <div className="text-lg font-bold text-gray-900 mb-2">1天衝刺方案</div>
              <div className="text-3xl font-black text-blue-600 mb-4">NT$ 149</div>
              <p className="text-sm text-gray-500 mb-6">適合考前最後衝刺，快速複習所有錯題與數字題。</p>
                <button 
                  onClick={() => handleSubscribe(1)}
                  disabled={isPro}
                  className={`w-full py-3 font-bold rounded-xl transition-colors mt-auto ${
                    isPro 
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                  }`}
                >
                  {isPro ? '已開通專業版' : '立即訂閱'}
                </button>
            </div>
            
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col items-center text-center relative overflow-hidden">
              <div className="text-lg font-bold text-gray-900 mb-2">3天速成方案</div>
              <div className="text-3xl font-black text-blue-600 mb-4">NT$ 299</div>
              <p className="text-sm text-gray-500 mb-6">適合考前週末衝刺，針對弱點題型加強記憶。</p>
                <button 
                  onClick={() => handleSubscribe(3)}
                  disabled={isPro}
                  className={`w-full py-3 font-bold rounded-xl transition-colors mt-auto ${
                    isPro 
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                  }`}
                >
                  {isPro ? '已開通專業版' : '立即訂閱'}
                </button>
            </div>
            
            <div className="bg-blue-600 rounded-2xl p-6 shadow-xl border border-blue-500 flex flex-col items-center text-center relative transform lg:-translate-y-4">
              <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1 rounded-bl-lg">最受歡迎</div>
              <div className="text-lg font-bold text-white mb-2">7天密集方案</div>
              <div className="text-3xl font-black text-white mb-4">NT$ 499</div>
              <p className="text-sm text-blue-100 mb-6">適合考前一週密集訓練，完整掌握各類題型與法規。</p>
                <button 
                  onClick={() => handleSubscribe(7)}
                  disabled={isPro}
                  className={`w-full py-3 font-bold rounded-xl transition-colors mt-auto shadow-sm ${
                    isPro 
                    ? 'bg-blue-800 text-blue-300 cursor-not-allowed' 
                    : 'bg-white text-blue-600 hover:bg-gray-50'
                  }`}
                >
                  {isPro ? '已開通專業版' : '立即訂閱'}
                </button>
            </div>
            
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col items-center text-center relative overflow-hidden">
              <div className="text-lg font-bold text-gray-900 mb-2">30天穩紮穩打</div>
              <div className="text-3xl font-black text-blue-600 mb-4">NT$ 899</div>
              <p className="text-sm text-gray-500 mb-6">適合提早準備，從容應對，確保萬無一失。</p>
                <button 
                  onClick={() => handleSubscribe(30)}
                  disabled={isPro}
                  className={`w-full py-3 font-bold rounded-xl transition-colors mt-auto ${
                    isPro 
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                  }`}
                >
                  {isPro ? '已開通專業版' : '立即訂閱'}
                </button>
            </div>
          </div>
        </div>
        
        {showModeModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl"
                >
                    <h3 className="text-xl font-bold mb-4 text-center">
                        {pendingBank === 'easy-bank' ? '簡單題型題庫' : pendingBank === 'brainless-bank' ? '無腦題型題庫' : '選擇測驗模式'}
                    </h3>
                    {selectedModeForChunks ? (
                        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
                            {(() => {
                                const chunkCount = getChunkCount(pendingBank!, selectedModeForChunks as any);
                                const qList = pendingBank === 'car' ? carRegulationsQuestions : pendingBank === 'mech-choice' ? mechChoiceQuestions : pendingBank === 'env' ? envKnowledgeQuestions : pendingBank === 'integrity' ? integritySafetyQuestions : allQuestions;
                                const totalQs = selectedModeForChunks === 'smart' 
                                    ? qList.length
                                    : selectedModeForChunks === 'wrong'
                                    ? qList.filter(q => currentHistory[q.id]?.incorrect > 0).length
                                    : selectedModeForChunks === 'easy'
                                    ? qList.filter(q => currentHistory[q.id]?.isEasy).length
                                    : selectedModeForChunks === 'easy-bank'
                                    ? easyQuestionsCount
                                    : selectedModeForChunks === 'brainless-bank'
                                    ? brainlessQuestionsCount
                                    : qList.filter(q => ['天', '月', '年', '罰', '元', '幣', '公里', '公尺', '公分'].some(k => q.question.includes(k) || q.description?.includes(k))).length;
                                
                                const chunkSize = 50;
                                
                                return (
                                    <>
                                        {Array.from({ length: chunkCount }).map((_, i) => {
                                            const qCount = (i === chunkCount - 1) ? (totalQs % chunkSize || chunkSize) : chunkSize;
                                            
                                            if (selectedModeForChunks === 'easy-bank') {
                                                const testRecord = easyBankTestHistory.find(h => h.testId === i);
                                                const attemptsCount = easyBankTestHistory.filter(h => h.testId === i).length;
                                                const isCompleted = attemptsCount > 0;
                                                
                                                return (
                                                    <button
                                                        key={i}
                                                        id={`easy-bank-btn-${i}`}
                                                        onClick={() => startQuiz(pendingBank!, -1, selectedModeForChunks as any, 'list', i)}
                                                        className={`w-full py-3 px-4 rounded-xl font-bold transition-colors flex justify-between items-center ${
                                                            isCompleted 
                                                            ? 'bg-green-50 hover:bg-green-100 text-green-700 border border-green-200' 
                                                            : 'bg-green-50 hover:bg-green-100 text-green-700'
                                                        }`}
                                                    >
                                                        <div className="flex flex-col items-start gap-1">
                                                            <div className="flex items-center gap-2">
                                                                <span>測驗 {i + 1}</span>
                                                                {isCompleted && <span className="text-xs bg-green-200 text-green-800 px-2 py-0.5 rounded-full">已完成</span>}
                                                                <span className="text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full">測驗 {attemptsCount} 次</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            {isCompleted && testRecord && (
                                                                <span className="text-sm font-normal text-green-600">{testRecord.accuracy}分</span>
                                                            )}
                                                            <span className={`text-sm font-normal px-2 py-1 rounded-md ${isCompleted ? 'bg-green-200' : 'bg-green-200'}`}>{qCount} 題</span>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    resetEasyBankTestHistoryForTest(i);
                                                                    setEasyBankTestHistory(getEasyBankTestHistory());
                                                                }}
                                                                className={`p-1.5 rounded-full transition-colors ml-1 ${attemptsCount > 0 ? 'hover:bg-gray-200 text-gray-500' : 'text-gray-300 cursor-not-allowed'}`}
                                                                title="歸零測驗次數"
                                                                disabled={attemptsCount === 0}
                                                            >
                                                                <RotateCcw className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    </button>
                                                );
                                            }
                                            
                                            if (selectedModeForChunks === 'brainless-bank') {
                                                return (
                                                    <button
                                                        key={i}
                                                        id={`brainless-bank-btn-${i}`}
                                                        onClick={() => startQuiz(pendingBank!, -1, selectedModeForChunks as any, 'list', i)}
                                                        className="w-full py-3 px-4 rounded-xl font-bold transition-colors flex justify-between items-center bg-orange-50 hover:bg-orange-100 text-orange-700"
                                                    >
                                                        <span>測驗 {i + 1} ({qCount}題)</span>
                                                    </button>
                                                );
                                            }
                                            
                                            return (
                                                <button
                                                    key={i}
                                                    onClick={() => startQuiz(pendingBank!, -1, selectedModeForChunks as any, 'list', i)}
                                                    className={`w-full py-3 rounded-xl font-bold transition-colors ${
                                                        selectedModeForChunks === 'smart' ? 'bg-purple-50 hover:bg-purple-100 text-purple-700' :
                                                        selectedModeForChunks === 'numbers' ? 'bg-yellow-50 hover:bg-yellow-100 text-yellow-700' :
                                                        (selectedModeForChunks === 'easy' || selectedModeForChunks === 'easy-bank') ? 'bg-green-50 hover:bg-green-100 text-green-700' :
                                                        selectedModeForChunks === 'brainless-bank' ? 'bg-orange-50 hover:bg-orange-100 text-orange-700' :
                                                        'bg-red-50 hover:bg-red-100 text-red-700'
                                                    }`}
                                                >
                                                    測驗 {i + 1} ({qCount}題)
                                                </button>
                                            );
                                        })}
                                        {selectedModeForChunks === 'easy-bank' && (() => {
                                            const easyWrongQuestions = allQuestions.filter(q => currentHistory[q.id]?.isEasy && !currentHistory[q.id]?.isBrainless && currentHistory[q.id]?.incorrect > 0);
                                            const easyWrongCount = easyWrongQuestions.length;
                                            if (easyWrongCount === 0) {
                                                return (
                                                    <button 
                                                        key="easy-wrong-empty"
                                                        className="w-full py-3 px-4 rounded-xl font-bold transition-colors flex justify-between items-center bg-gray-50 text-gray-400 border border-gray-200 cursor-not-allowed mt-2"
                                                    >
                                                        <div className="flex flex-col items-start gap-1">
                                                            <div className="flex items-center gap-2">
                                                                <span>測驗 {chunkCount + 1}-1 簡單提醒常錯提醒</span>
                                                            </div>
                                                            <div className="flex flex-wrap items-center gap-2 text-xs font-normal opacity-75">
                                                                <span>總計: 0 題</span>
                                                            </div>
                                                        </div>
                                                    </button>
                                                );
                                            }
                                            
                                            const easyWrongChunkCount = Math.ceil(easyWrongCount / 50);
                                            return Array.from({ length: easyWrongChunkCount }).map((_, i) => {
                                                const testNum = chunkCount + i;
                                                const qCount = (i === easyWrongChunkCount - 1) ? (easyWrongCount % 50 || 50) : 50;
                                                const testRecord = easyBankTestHistory.find(h => h.testId === testNum);
                                                const attemptsCount = easyBankTestHistory.filter(h => h.testId === testNum).length;
                                                const isCompleted = attemptsCount > 0;
                                                
                                                return (
                                                    <button
                                                        key={`easy-wrong-${i}`}
                                                        id={`easy-bank-btn-${testNum}`}
                                                        onClick={() => startQuiz('easy-bank', -1, 'easy-bank-wrong' as any, 'list', testNum)}
                                                        className={`w-full py-3 px-4 rounded-xl font-bold transition-colors flex justify-between items-center mt-2 ${
                                                            isCompleted 
                                                            ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200' 
                                                            : 'bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 shadow-sm'
                                                        }`}
                                                    >
                                                        <div className="flex flex-col items-start gap-1">
                                                            <div className="flex items-center gap-2">
                                                                <span>測驗 {chunkCount + 1}-{i + 1} 簡單提醒常錯提醒</span>
                                                                {isCompleted && <span className="text-xs bg-blue-200 text-blue-800 px-2 py-0.5 rounded-full">已完成</span>}
                                                                <span className="text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full">測驗 {attemptsCount} 次</span>
                                                            </div>
                                                            <div className="flex flex-wrap items-center gap-2 text-xs font-normal opacity-75">
                                                                <span>總計: {qCount} 題</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            {isCompleted && testRecord && (
                                                                <span className="text-sm font-normal text-blue-600">{testRecord.accuracy}分</span>
                                                            )}
                                                            <span className={`text-sm font-normal px-2 py-1 rounded-md ${isCompleted ? 'bg-blue-200 text-blue-800' : 'bg-purple-200 text-purple-800'}`}>{qCount} 題</span>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    resetEasyBankTestHistoryForTest(testNum);
                                                                    setEasyBankTestHistory(getEasyBankTestHistory());
                                                                }}
                                                                className={`p-1.5 rounded-full transition-colors ml-1 ${attemptsCount > 0 ? 'hover:bg-gray-200 text-gray-500' : 'text-gray-300 cursor-not-allowed'}`}
                                                                title="歸零測驗次數"
                                                                disabled={attemptsCount === 0}
                                                            >
                                                                <RotateCcw className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    </button>
                                                );
                                            });
                                        })()}
                                        {chunkCount === 0 && (
                                            <div className="text-center text-gray-500 py-4">
                                                此模式目前沒有題目
                                            </div>
                                        )}
                                    </>
                                );
                            })()}
                            {pendingBank !== 'easy-bank' && pendingBank !== 'brainless-bank' && (
                                <button 
                                    onClick={() => setSelectedModeForChunks(null)}
                                    className="mt-4 w-full py-2 text-gray-400 hover:text-gray-600 font-medium"
                                >
                                    返回
                                </button>
                            )}
                            {(pendingBank === 'easy-bank' || pendingBank === 'brainless-bank') && (
                                <button 
                                    onClick={() => setShowModeModal(false)}
                                    className="mt-4 w-full py-2 text-gray-400 hover:text-gray-600 font-medium"
                                >
                                    取消
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <button 
                                onClick={() => setSelectedModeForChunks('smart')}
                                className="w-full py-3 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl font-bold transition-colors"
                            >
                                不重複測驗 (列表模式)
                            </button>
                            <button 
                                onClick={() => setSelectedModeForChunks('numbers')}
                                className="w-full py-3 bg-yellow-50 hover:bg-yellow-100 text-yellow-700 rounded-xl font-bold transition-colors"
                            >
                                數字與罰則
                            </button>
                            <button 
                                onClick={() => setSelectedModeForChunks('wrong')}
                                className="w-full py-3 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl font-bold transition-colors"
                            >
                                錯題複習 (此題庫)
                            </button>
                            <button 
                                onClick={() => setSelectedModeForChunks('easy')}
                                className="w-full py-3 bg-green-50 hover:bg-green-100 text-green-700 rounded-xl font-bold transition-colors"
                            >
                                簡單題目 (已標記)
                            </button>
                        </div>
                    )}
                    {!selectedModeForChunks && (
                        <button 
                            onClick={() => setShowModeModal(false)}
                            className="mt-6 w-full py-2 text-gray-400 hover:text-gray-600 font-medium"
                        >
                            取消
                        </button>
                    )}
                </motion.div>
            </div>
        )}
        
        {showRealTestModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl max-h-[80vh] flex flex-col"
                >
                    <h3 className="text-xl font-bold mb-2 text-center">實戰測驗</h3>
                    <p className="text-sm text-gray-500 text-center mb-4">
                        本測驗包含所有題庫共 {allQuestions.length} 題，旨在模擬真實考試情境，幫助您熟悉混合題型並檢驗學習成效。
                    </p>
                    
                    {(() => {
                        const order = getRealTestOrder(allQuestions.map(q => q.id));
                        const totalTests = Math.ceil(order.length / 50);
                        const reversedRealTestHistory = [...realTestHistory].sort((a, b) => b.date - a.date);
                        const completedTestIds = new Set(realTestHistory.map(h => h.testId));
                        
                        let remainingQuestions = 0;
                        let validCompletedTestsCount = 0;
                        let totalNonEasyQuestions = 0;
                        let activeTestsCount = 0;

                        Array.from({ length: totalTests }).forEach((_, i) => {
                            const testNum = i + 1;
                            const startIndex = (testNum - 1) * 50;
                            const endIndex = Math.min(startIndex + 50, order.length);
                            const setIds = order.slice(startIndex, endIndex).filter(id => !currentHistory[id]?.isEasy && !currentHistory[id]?.isBrainless);
                            
                            if (setIds.length > 0) {
                                activeTestsCount++;
                                totalNonEasyQuestions += setIds.length;
                                if (completedTestIds.has(testNum)) {
                                    validCompletedTestsCount++;
                                } else {
                                    remainingQuestions += setIds.length;
                                }
                            }
                        });
                        
                        const allQuestionIds = new Set(allQuestions.map(q => q.id));
                        const hardQuestionIds = new Set(Object.keys(currentHistory).filter(id => currentHistory[id].isHard && !currentHistory[id].isBrainless && allQuestionIds.has(id)));
                        const bossQuestionIds = new Set(Object.keys(currentHistory).filter(id => currentHistory[id].isBoss && !currentHistory[id].isBrainless && allQuestionIds.has(id)));

                        return (
                            <>
                                <div className="bg-gray-50 rounded-xl p-4 mb-4 text-center">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-sm font-bold text-gray-600">測驗進度</span>
                                        <span className="text-sm font-bold text-pink-600">{validCompletedTestsCount} / {activeTestsCount} 份</span>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                                        <div className="bg-pink-500 h-2 rounded-full" style={{ width: `${activeTestsCount > 0 ? (validCompletedTestsCount / activeTestsCount) * 100 : 0}%` }}></div>
                                    </div>
                                    <div className="text-xs text-gray-500">
                                        總題數: {totalNonEasyQuestions} 題 | 剩餘: <span className="font-bold text-gray-700">{remainingQuestions}</span> 題未做
                                    </div>
                                </div>

                                <div className="overflow-y-auto flex-1 pr-2 space-y-2 mb-4">
                                    <button 
                                        onClick={() => startQuiz('real-test', 0, 'random', 'list')}
                                        className="w-full py-3 px-4 rounded-xl font-bold transition-colors flex justify-between items-center bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 mb-4"
                                    >
                                        <div className="flex flex-col items-start gap-1">
                                            <div className="flex items-center gap-2">
                                                <span>總複習：實戰測驗 01~35 (全)</span>
                                                <span className="text-xs bg-blue-200 text-blue-800 px-2 py-0.5 rounded-full">大會考</span>
                                            </div>
                                            <div className="text-xs font-normal opacity-75">
                                                包含前 35 份測驗的所有未標記簡單的題目
                                            </div>
                                        </div>
                                    </button>
                                    
                                    {Array.from({ length: totalTests }).map((_, i) => {
                                        const testNum = i + 1;
                                        const startIndex = (testNum - 1) * 50;
                                        const endIndex = Math.min(startIndex + 50, order.length);
                                        const setIds = order.slice(startIndex, endIndex).filter(id => !currentHistory[id]?.isEasy && !currentHistory[id]?.isBrainless);
                                        const qCount = setIds.length;
                                        
                                        if (qCount === 0) return null;
                                        
                                        const isCompleted = completedTestIds.has(testNum);
                                        const testRecord = reversedRealTestHistory.find(h => h.testId === testNum);
                                        const attemptsCount = realTestHistory.filter(h => h.testId === testNum).length;
                                        
                                        const hardCount = setIds.filter(id => hardQuestionIds.has(id)).length;
                                        
                                        const carCount = setIds.filter(id => id.startsWith('car_')).length;
                                        const mechCount = setIds.filter(id => id.startsWith('mech_')).length;
                                        const envCount = setIds.filter(id => id.startsWith('env_')).length;
                                        const intCount = setIds.filter(id => id.startsWith('int_')).length;

                                        return (
                                            <button 
                                                key={testNum}
                                                id={`real-test-btn-${testNum}`}
                                                onClick={() => startQuiz('real-test', testNum, 'random', 'list')}
                                                className={`w-full py-3 px-4 rounded-xl font-bold transition-colors flex justify-between items-center ${
                                                    isCompleted 
                                                    ? 'bg-green-50 hover:bg-green-100 text-green-700 border border-green-200' 
                                                    : 'bg-pink-50 hover:bg-pink-100 text-pink-700'
                                                }`}
                                            >
                                                <div className="flex flex-col items-start gap-1">
                                                    <div className="flex items-center gap-2">
                                                        <span>實戰測驗 {String(testNum).padStart(2, '0')}</span>
                                                        {isCompleted && <span className="text-xs bg-green-200 text-green-800 px-2 py-0.5 rounded-full">已完成</span>}
                                                        <span className="text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full">測驗 {attemptsCount} 次</span>
                                                    </div>
                                                    <div className="flex flex-wrap items-center gap-2 text-xs font-normal opacity-75">
                                                        {carCount > 0 && <span>汽車法規: {carCount}</span>}
                                                        {mechCount > 0 && <span>機械常識: {mechCount}</span>}
                                                        {envCount > 0 && <span>環保常識: {envCount}</span>}
                                                        {intCount > 0 && <span>廉政職安: {intCount}</span>}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    {hardCount > 0 && (
                                                        <span className="text-xs bg-purple-100 text-purple-600 px-2 py-1 rounded-md flex items-center gap-1">
                                                            <AlertCircle className="w-3 h-3" />
                                                            常錯 {hardCount} 題
                                                        </span>
                                                    )}
                                                    {isCompleted && testRecord && (
                                                        <span className="text-sm font-normal text-green-600">{testRecord.accuracy}分</span>
                                                    )}
                                                    <span className={`text-sm font-normal px-2 py-1 rounded-md ${isCompleted ? 'bg-green-200' : 'bg-pink-200'}`}>{qCount} 題</span>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            resetRealTestHistoryForTest(testNum);
                                                            setRealTestHistory(getRealTestHistory());
                                                        }}
                                                        className={`p-1.5 rounded-full transition-colors ml-1 ${attemptsCount > 0 ? 'hover:bg-gray-200 text-gray-500' : 'text-gray-300 cursor-not-allowed'}`}
                                                        title="歸零測驗次數"
                                                        disabled={attemptsCount === 0}
                                                    >
                                                        <RotateCcw className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </button>
                                        );
                                    })}
                                    
                                    {/* Test 36: Hard Questions */}
                                    {(() => {
                                        const hardCount = hardQuestionIds.size;
                                        if (hardCount === 0) {
                                            const testNum = totalTests + 1;
                                            return (
                                                <button 
                                                    key={testNum}
                                                    id={`real-test-btn-${testNum}`}
                                                    className="w-full py-3 px-4 rounded-xl font-bold transition-colors flex justify-between items-center bg-gray-50 text-gray-400 border border-gray-200 cursor-not-allowed"
                                                >
                                                    <div className="flex flex-col items-start gap-1">
                                                        <div className="flex items-center gap-2">
                                                            <span>實戰測驗”常“錯題目{totalTests + 1}-1</span>
                                                        </div>
                                                        <div className="flex flex-wrap items-center gap-2 text-xs font-normal opacity-75">
                                                            <span>總計: 0 題</span>
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        }

                                        const hardTestCount = Math.ceil(hardCount / 50);
                                        return Array.from({ length: hardTestCount }).map((_, i) => {
                                            const testNum = totalTests + 1 + i;
                                            const isCompleted = completedTestIds.has(testNum);
                                            const testRecord = reversedRealTestHistory.find(h => h.testId === testNum);
                                            const attemptsCount = realTestHistory.filter(h => h.testId === testNum).length;
                                            
                                            const isLast = i === hardTestCount - 1;
                                            const qCount = isLast ? (hardCount % 50 || 50) : 50;

                                            return (
                                                <button 
                                                    key={testNum}
                                                    id={`real-test-btn-${testNum}`}
                                                    onClick={() => startQuiz('real-test', testNum, 'random', 'list')}
                                                    className={`w-full py-3 px-4 rounded-xl font-bold transition-colors flex justify-between items-center ${
                                                        isCompleted 
                                                        ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200' 
                                                        : 'bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 shadow-sm'
                                                    }`}
                                                >
                                                    <div className="flex flex-col items-start gap-1">
                                                        <div className="flex items-center gap-2">
                                                            <span>實戰測驗”常“錯題目{totalTests + 1}-{i + 1}</span>
                                                            {isCompleted && <span className="text-xs bg-blue-200 text-blue-800 px-2 py-0.5 rounded-full">已完成</span>}
                                                            <span className="text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full">測驗 {attemptsCount} 次</span>
                                                        </div>
                                                        <div className="flex flex-wrap items-center gap-2 text-xs font-normal opacity-75">
                                                            <span>總計: {qCount} 題</span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {isCompleted && testRecord && (
                                                            <span className="text-sm font-normal text-blue-600">{testRecord.accuracy}分</span>
                                                        )}
                                                        <span className={`text-sm font-normal px-2 py-1 rounded-md ${isCompleted ? 'bg-blue-200 text-blue-800' : 'bg-purple-200 text-purple-800'}`}>{qCount} 題</span>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                resetRealTestHistoryForTest(testNum);
                                                                setRealTestHistory(getRealTestHistory());
                                                            }}
                                                            className={`p-1.5 rounded-full transition-colors ml-1 ${attemptsCount > 0 ? 'hover:bg-gray-200 text-gray-500' : 'text-gray-300 cursor-not-allowed'}`}
                                                            title="歸零測驗次數"
                                                            disabled={attemptsCount === 0}
                                                        >
                                                            <RotateCcw className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </button>
                                            );
                                        });
                                    })()}

                                    {/* Test 37: Boss Questions */}
                                    {(() => {
                                        const hardCount = hardQuestionIds.size;
                                        const hardTestCount = Math.max(1, Math.ceil(hardCount / 50));
                                        const bossCount = bossQuestionIds.size;
                                        
                                        if (bossCount === 0) {
                                            const testNum = totalTests + hardTestCount + 1;
                                            return (
                                                <button 
                                                    key={testNum}
                                                    id={`real-test-btn-${testNum}`}
                                                    className="w-full py-3 px-4 rounded-xl font-bold transition-colors flex justify-between items-center bg-gray-50 text-gray-400 border border-gray-200 cursor-not-allowed mt-2"
                                                >
                                                    <div className="flex flex-col items-start gap-1">
                                                        <div className="flex items-center gap-2">
                                                            <span>實戰測驗”屢“錯題目{totalTests + hardTestCount + 1}-1</span>
                                                        </div>
                                                        <div className="flex flex-wrap items-center gap-2 text-xs font-normal opacity-75">
                                                            <span>總計: 0 題</span>
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        }

                                        const bossTestCount = Math.ceil(bossCount / 50);
                                        return Array.from({ length: bossTestCount }).map((_, i) => {
                                            const testNum = totalTests + hardTestCount + 1 + i;
                                            const isCompleted = completedTestIds.has(testNum);
                                            const testRecord = reversedRealTestHistory.find(h => h.testId === testNum);
                                            const attemptsCount = realTestHistory.filter(h => h.testId === testNum).length;
                                            
                                            const isLast = i === bossTestCount - 1;
                                            const qCount = isLast ? (bossCount % 50 || 50) : 50;

                                            return (
                                                <button 
                                                    key={testNum}
                                                    id={`real-test-btn-${testNum}`}
                                                    onClick={() => startQuiz('real-test', testNum, 'random', 'list')}
                                                    className={`w-full py-3 px-4 rounded-xl font-bold transition-colors flex justify-between items-center mt-2 ${
                                                        isCompleted 
                                                        ? 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200' 
                                                        : 'bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 shadow-sm'
                                                    }`}
                                                >
                                                    <div className="flex flex-col items-start gap-1">
                                                        <div className="flex items-center gap-2">
                                                            <span>實戰測驗”屢“錯題目{totalTests + hardTestCount + 1}-{i + 1}</span>
                                                            {isCompleted && <span className="text-xs bg-red-200 text-red-800 px-2 py-0.5 rounded-full">已完成</span>}
                                                            <span className="text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full">測驗 {attemptsCount} 次</span>
                                                        </div>
                                                        <div className="flex flex-wrap items-center gap-2 text-xs font-normal opacity-75">
                                                            <span>總計: {qCount} 題</span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {isCompleted && testRecord && (
                                                            <span className="text-sm font-normal text-red-600">{testRecord.accuracy}分</span>
                                                        )}
                                                        <span className={`text-sm font-normal px-2 py-1 rounded-md ${isCompleted ? 'bg-red-200 text-red-800' : 'bg-orange-200 text-orange-800'}`}>{qCount} 題</span>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                resetRealTestHistoryForTest(testNum);
                                                                setRealTestHistory(getRealTestHistory());
                                                            }}
                                                            className={`p-1.5 rounded-full transition-colors ml-1 ${attemptsCount > 0 ? 'hover:bg-gray-200 text-gray-500' : 'text-gray-300 cursor-not-allowed'}`}
                                                            title="歸零測驗次數"
                                                            disabled={attemptsCount === 0}
                                                        >
                                                            <RotateCcw className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </button>
                                            );
                                        });
                                    })()}
                                </div>
                                
                                <div className="flex gap-2 shrink-0">
                                    {isPro && (
                                        <button 
                                            onClick={() => setShowResetConfirm(true)}
                                            className="flex-1 py-2 bg-gray-100 text-gray-600 hover:bg-gray-200 rounded-xl font-medium transition-colors"
                                        >
                                            重置進度
                                        </button>
                                    )}
                                    <button 
                                        onClick={() => setShowRealTestModal(false)}
                                        className="flex-1 py-2 bg-gray-800 text-white hover:bg-gray-900 rounded-xl font-medium transition-colors"
                                    >
                                        關閉
                                    </button>
                                </div>
                            </>
                        );
                    })()}
                </motion.div>
            </div>
        )}

        {showResetConfirm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
                <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl"
                >
                    <h3 className="text-xl font-bold mb-2 text-center text-gray-900">確定要重置進度嗎？</h3>
                    <p className="text-sm text-gray-500 text-center mb-6">
                        這將會清除所有實戰測驗的完成紀錄，並重新打亂所有題目順序。此操作無法復原。
                    </p>
                    <div className="flex gap-3">
                        <button 
                            onClick={() => setShowResetConfirm(false)}
                            className="flex-1 py-2.5 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-xl font-medium transition-colors"
                        >
                            取消
                        </button>
                        <button 
                            onClick={() => {
                                resetRealTestProgress();
                                setRealTestHistory([]);
                                setShowResetConfirm(false);
                            }}
                            className="flex-1 py-2.5 bg-red-500 text-white hover:bg-red-600 rounded-xl font-medium transition-colors shadow-sm"
                        >
                            確定重置
                        </button>
                    </div>
                </motion.div>
            </div>
        )}

        {showInAppBrowserWarning && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] p-4">
                <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl relative"
                >
                    <button 
                        onClick={() => setShowInAppBrowserWarning(false)}
                        className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1"
                    >
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                    <div className="flex justify-center mb-4">
                        <div className="w-16 h-16 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center">
                            <AlertTriangle className="w-8 h-8" />
                        </div>
                    </div>
                    <h3 className="text-xl font-bold mb-2 text-center text-gray-900">請使用外部瀏覽器開啟</h3>
                    <p className="text-sm text-gray-500 text-center mb-4">
                        您目前使用的是 LINE 或 FB 內建瀏覽器。<br/><br/>
                        為了保護您的帳號安全，Google <strong>禁止</strong>在內建瀏覽器中登入，強行登入會導致畫面卡住或報錯。<br/><br/>
                        請點擊下方按鈕，或點擊右上角的「⋮」選擇<strong>「以預設瀏覽器開啟」</strong>。
                    </p>
                    
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-6 text-sm text-blue-800 text-left">
                        <p className="font-bold mb-2 flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            LINE 用戶一勞永逸設定法：
                        </p>
                        <ol className="list-decimal pl-5 space-y-1">
                            <li>打開 LINE，點選主頁右上角的「設定」(齒輪圖示)</li>
                            <li>點選「LINE Labs」</li>
                            <li>開啟「使用預設瀏覽器開啟連結」選項</li>
                        </ol>
                        <p className="mt-2 text-xs text-blue-600">設定後，未來點擊連結都會自動用 Safari 或 Chrome 開啟，不再卡關！</p>
                    </div>

                    <div className="flex flex-col gap-3">
                        {/android/i.test(navigator.userAgent) ? (
                            <button 
                                onClick={() => {
                                    const url = window.location.href;
                                    window.location.href = `intent://${url.replace(/^https?:\/\//i, '')}#Intent;scheme=https;package=com.android.chrome;end;`;
                                }}
                                className="w-full py-3 bg-blue-600 text-white hover:bg-blue-700 rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
                            >
                                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 2.182c2.404 0 4.59.866 6.283 2.302l-5.11 8.85H2.336A9.82 9.82 0 0 1 12 2.182zm-7.614 4.576a9.78 9.78 0 0 1 2.91-2.61l5.11 8.85L7.29 21.85A9.82 9.82 0 0 1 4.386 6.758zm15.228 0A9.82 9.82 0 0 1 12 21.818v-9.636l8.85-5.11a9.78 9.78 0 0 1-1.236 4.262z"/>
                                </svg>
                                使用 Chrome App 開啟
                            </button>
                        ) : (
                            <a 
                                href={window.location.href + (window.location.href.includes('?') ? '&' : '?') + 'openExternalBrowser=1'}
                                className="w-full py-3 bg-blue-600 text-white hover:bg-blue-700 rounded-xl font-bold transition-colors flex items-center justify-center gap-2 text-center"
                            >
                                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 2.182c2.404 0 4.59.866 6.283 2.302l-5.11 8.85H2.336A9.82 9.82 0 0 1 12 2.182zm-7.614 4.576a9.78 9.78 0 0 1 2.91-2.61l5.11 8.85L7.29 21.85A9.82 9.82 0 0 1 4.386 6.758zm15.228 0A9.82 9.82 0 0 1 12 21.818v-9.636l8.85-5.11a9.78 9.78 0 0 1-1.236 4.262z"/>
                                </svg>
                                使用 Safari / 預設瀏覽器開啟
                            </a>
                        )}
                        <button 
                            onClick={() => {
                                navigator.clipboard.writeText(window.location.href);
                                alert('網址已複製！請打開 Safari 或 Chrome 貼上網址。');
                            }}
                            className="w-full py-3 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-xl font-bold transition-colors"
                        >
                            複製網址，我自己去瀏覽器貼上
                        </button>
                        <button 
                            onClick={() => handleLogin(true)}
                            className="w-full py-3 text-gray-400 hover:text-gray-600 text-sm font-medium transition-colors"
                        >
                            我了解風險，仍要嘗試登入
                        </button>
                    </div>
                </motion.div>
            </div>
        )}

        <footer className="mt-16 text-center text-gray-400 text-sm space-y-2">
            <p>資料來源：交通部公路局、新北市政府環境保護局</p>
            <p className="text-gray-300 text-xs">
              2026 全台最知名清潔隊招考、環保局招考線上測驗網站。提供最新環保常識、交通法規、機械常識題庫與模擬考，助您一次考取垃圾車司機與清潔隊員！
            </p>
        </footer>
      </div>
    </div>
  );
}

function Card({ title, count, icon, onClick, color, subtitle, onExport }: any) {
    // Import CheckCircle2 locally if needed, but it's passed as prop or used from parent scope if imported.
    // Actually icon is passed as ReactNode.
  return (
    <div className="relative group h-full">
      <motion.button
        whileHover={{ y: -4, scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        className="w-full h-full bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all text-left relative overflow-hidden flex flex-col justify-between"
      >
        <div className={`absolute top-0 right-0 w-20 h-20 md:w-24 md:h-24 ${color} opacity-5 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110`} />
        
        <div className={`w-10 h-10 md:w-12 md:h-12 ${color} rounded-xl flex items-center justify-center text-white mb-3 md:mb-4 shadow-lg shadow-${color.split('-')[1]}-200 shrink-0`}>
          {icon}
        </div>
        
        <div>
          <h3 className="text-lg md:text-xl font-bold text-gray-900 mb-1 leading-tight">{title}</h3>
          <p className="text-xs md:text-sm text-gray-500 font-medium line-clamp-2">
            {subtitle ? subtitle : `共 ${count} 題`}
          </p>
        </div>
      </motion.button>
      {onExport && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onExport();
          }}
          className="absolute top-3 right-3 md:top-4 md:right-4 p-2 bg-white/80 hover:bg-white text-gray-400 hover:text-blue-600 rounded-full shadow-sm border border-gray-100 transition-colors z-10"
          title="匯出題目 PDF"
        >
          <Printer className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}



export default function App() {
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('theme-mode') === 'dark';
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('eye-care-dark');
      localStorage.setItem('theme-mode', 'dark');
    } else {
      document.documentElement.classList.remove('eye-care-dark');
      localStorage.setItem('theme-mode', 'light');
    }
  }, [isDarkMode]);

  const renderDarkModeToggle = () => (
    <button
      onClick={() => setIsDarkMode(prev => !prev)}
      className="fixed bottom-6 left-6 p-3 bg-gray-800 text-yellow-500 hover:bg-gray-700 hover:text-yellow-400 rounded-full shadow-xl transition-all opacity-70 hover:opacity-100"
      title="切換護眼夜間模式"
      style={{ zIndex: 99999 }}
      data-theme-ignore
    >
      {isDarkMode ? <Sun className="w-6 h-6" /> : <Moon className="w-6 h-6" />}
    </button>
  );

  return (
    <>
      {renderDarkModeToggle()}
      <AppContent 
        isDarkMode={isDarkMode} 
        setIsDarkMode={setIsDarkMode} 
        renderDarkModeToggle={renderDarkModeToggle} 
      />
    </>
  );
}
