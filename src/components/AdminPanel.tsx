import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, orderBy, doc, updateDoc, deleteField } from 'firebase/firestore';
import { db } from '../firebase';
import { ArrowLeft, Users, CreditCard, Calendar, CheckCircle, XCircle, RefreshCw, Ban, DollarSign, Clock, Unlock } from 'lucide-react';

interface AdminPanelProps {
  onExit: () => void;
}

interface UserData {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  isPro: boolean;
  proUntil?: string;
  createdAt: string;
  lastPaymentAmount?: number;
  lastPaymentDays?: number;
  lastPaymentDate?: string;
}

export default function AdminPanel({ onExit }: AdminPanelProps) {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // Modal states
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    type: 'grant' | 'revoke' | 'alert' | null;
    userId?: string;
    userName?: string;
    message?: string;
  }>({ isOpen: false, type: null });
  const [grantDays, setGrantDays] = useState('30');

  const showAlert = (message: string) => {
    setModalConfig({ isOpen: true, type: 'alert', message });
  };

  const closeModal = () => {
    setModalConfig({ isOpen: false, type: null });
    setGrantDays('30');
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const usersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as UserData[];
      setUsers(usersData);
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleSyncPayments = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/admin/sync-payments', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        showAlert(`同步成功！共更新了 ${data.syncedCount} 筆訂單。`);
        fetchUsers();
      } else {
        showAlert('同步失敗：' + data.error);
      }
    } catch (error) {
      showAlert('同步發生錯誤');
    } finally {
      setSyncing(false);
    }
  };

  const handleRevoke = (userId: string, userName: string) => {
    setModalConfig({ isOpen: true, type: 'revoke', userId, userName });
  };

  const executeRevoke = async () => {
    if (!modalConfig.userId) return;
    try {
      const res = await fetch('/api/admin/revoke-pro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: modalConfig.userId })
      });
      const data = await res.json();
      if (data.success) {
        showAlert('已成功取消該用戶的專業版資格。');
        fetchUsers();
      } else {
        showAlert('取消失敗：' + data.error);
      }
    } catch (error) {
      showAlert('發生錯誤');
    }
  };

  const handleGrant = (userId: string, userName: string) => {
    setGrantDays('30');
    setModalConfig({ isOpen: true, type: 'grant', userId, userName });
  };

  const executeGrant = async () => {
    if (!modalConfig.userId) return;
    const days = parseInt(grantDays, 10);
    if (isNaN(days) || days <= 0) {
      showAlert('請輸入有效的天數');
      return;
    }

    try {
      const res = await fetch('/api/admin/grant-pro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: modalConfig.userId, days })
      });
      const data = await res.json();
      if (data.success) {
        showAlert(`已成功為該用戶開通 ${days} 天專業版。`);
        fetchUsers();
      } else {
        showAlert('開通失敗：' + data.error);
      }
    } catch (error) {
      showAlert('發生錯誤');
    }
  };

  const proUsers = users.filter(u => u.isPro);
  const totalRevenue = users.reduce((sum, u) => sum + ((u.lastPaymentAmount || 0) / 100), 0);

  const getRemainingDays = (proUntil?: string) => {
    if (!proUntil) return 0;
    const diff = new Date(proUntil).getTime() - new Date().getTime();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <button 
            onClick={onExit}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 font-medium px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            返回首頁
          </button>
          <div className="flex items-center gap-4">
            <button
              onClick={handleSyncPayments}
              disabled={syncing}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? '同步中...' : '同步 Stripe 訂單'}
            </button>
            <h1 className="text-2xl font-bold text-gray-900">後台管理系統</h1>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm text-gray-500 font-medium">總註冊人數</div>
              <div className="text-2xl font-bold text-gray-900">{users.length}</div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="w-12 h-12 bg-green-100 text-green-600 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm text-gray-500 font-medium">付費會員數</div>
              <div className="text-2xl font-bold text-gray-900">{proUsers.length}</div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm text-gray-500 font-medium">轉換率</div>
              <div className="text-2xl font-bold text-gray-900">
                {users.length > 0 ? Math.round((proUsers.length / users.length) * 100) : 0}%
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="w-12 h-12 bg-yellow-100 text-yellow-600 rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm text-gray-500 font-medium">總營收 (NT$)</div>
              <div className="text-2xl font-bold text-gray-900">{totalRevenue.toLocaleString()}</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <h2 className="text-lg font-bold text-gray-900">用戶列表</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-sm">
                  <th className="p-4 font-medium border-b border-gray-100">用戶名稱</th>
                  <th className="p-4 font-medium border-b border-gray-100">Email</th>
                  <th className="p-4 font-medium border-b border-gray-100">註冊時間</th>
                  <th className="p-4 font-medium border-b border-gray-100">狀態</th>
                  <th className="p-4 font-medium border-b border-gray-100">到期日</th>
                  <th className="p-4 font-medium border-b border-gray-100">剩餘時間</th>
                  <th className="p-4 font-medium border-b border-gray-100">最近付費金額</th>
                  <th className="p-4 font-medium border-b border-gray-100">操作</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-gray-500">載入中...</td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-gray-500">目前沒有用戶資料</td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50 border-b border-gray-50 last:border-0">
                      <td className="p-4 text-gray-900 font-medium">{u.displayName || '未提供'}</td>
                      <td className="p-4 text-gray-600">{u.email}</td>
                      <td className="p-4 text-gray-500 text-sm">
                        {new Date(u.createdAt).toLocaleDateString('zh-TW', {
                          year: 'numeric', month: '2-digit', day: '2-digit',
                          hour: '2-digit', minute: '2-digit'
                        })}
                      </td>
                      <td className="p-4">
                        {u.isPro ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                            <CheckCircle className="w-3 h-3" />
                            專業版
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                            <XCircle className="w-3 h-3" />
                            免費版
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-gray-600 text-sm">
                        {u.proUntil ? new Date(u.proUntil).toLocaleDateString('zh-TW', {
                          year: 'numeric', month: '2-digit', day: '2-digit'
                        }) : '-'}
                      </td>
                      <td className="p-4 text-gray-600 text-sm">
                        {u.isPro && u.proUntil ? (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {getRemainingDays(u.proUntil)} 天
                          </span>
                        ) : '-'}
                      </td>
                      <td className="p-4 text-gray-600 text-sm">
                        {u.lastPaymentAmount ? `NT$ ${u.lastPaymentAmount / 100}` : '-'}
                      </td>
                      <td className="p-4">
                        {u.isPro ? (
                          <button
                            onClick={() => handleRevoke(u.id, u.displayName)}
                            className="text-red-600 hover:text-red-800 hover:bg-red-50 p-2 rounded-lg transition-colors flex items-center gap-1 text-sm font-medium"
                            title="取消專業版資格"
                          >
                            <Ban className="w-4 h-4" />
                            取消資格
                          </button>
                        ) : (
                          <button
                            onClick={() => handleGrant(u.id, u.displayName)}
                            className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-2 rounded-lg transition-colors flex items-center gap-1 text-sm font-medium"
                            title="手動開通專業版"
                          >
                            <Unlock className="w-4 h-4" />
                            手動開通
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Custom Modals */}
      {modalConfig.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            {modalConfig.type === 'alert' && (
              <>
                <h3 className="text-lg font-bold text-gray-900 mb-4">系統提示</h3>
                <p className="text-gray-600 mb-6">{modalConfig.message}</p>
                <button
                  onClick={closeModal}
                  className="w-full bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700"
                >
                  確定
                </button>
              </>
            )}

            {modalConfig.type === 'revoke' && (
              <>
                <h3 className="text-lg font-bold text-gray-900 mb-4">確認取消資格</h3>
                <p className="text-gray-600 mb-6">
                  確定要取消 <strong>{modalConfig.userName || '該用戶'}</strong> 的專業版資格嗎？
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={closeModal}
                    className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-200"
                  >
                    取消
                  </button>
                  <button
                    onClick={executeRevoke}
                    className="flex-1 bg-red-600 text-white py-2 rounded-lg font-medium hover:bg-red-700"
                  >
                    確定取消
                  </button>
                </div>
              </>
            )}

            {modalConfig.type === 'grant' && (
              <>
                <h3 className="text-lg font-bold text-gray-900 mb-4">手動開通專業版</h3>
                <p className="text-gray-600 mb-4">
                  要為 <strong>{modalConfig.userName || '該用戶'}</strong> 開通幾天的專業版？
                </p>
                <input
                  type="number"
                  value={grantDays}
                  onChange={(e) => setGrantDays(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 mb-6 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  min="1"
                />
                <div className="flex gap-3">
                  <button
                    onClick={closeModal}
                    className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-200"
                  >
                    取消
                  </button>
                  <button
                    onClick={executeGrant}
                    className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700"
                  >
                    確定開通
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
