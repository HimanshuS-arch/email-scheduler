import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { LogOut, Loader2, Plus } from 'lucide-react';
import ComposeModal from '../components/ComposeModal';

// 1. 'any' use karne ki jagah proper Interface banaya hai
interface User {
  name: string;
  email: string;
  avatar_url?: string;
  slack_token?: string;
}

interface Email {
  id: string;
  recipient_email: string;
  subject: string;
  status: string;
  sent_at?: string;
  scheduled_at?: string;
}

export default function Dashboard() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  
  // 2. 'any' ki jagah apne banaye hue Interface use kiye hain
  const [user, setUser] = useState<User | null>(null);
  const [tab, setTab] = useState<'scheduled' | 'sent'>('scheduled');
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const token = params.get('token');
    if (token) localStorage.setItem('token', token);
    
    api.get('/api/auth/me')
      .then((r) => setUser(r.data))
      .catch(() => nav('/login'));
  }, [params, nav]); // 3. Dependencies add kar di hain

  // 4. fetchEmails ko useCallback mein daala taaki warning na aaye
  const fetchEmails = useCallback(() => {
    setLoading(true);
    api.get(`/api/emails?status=${tab}`)
      .then((r) => setEmails(r.data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [tab]);

  useEffect(() => {
    fetchEmails();
  }, [fetchEmails]); // 5. fetchEmails ko yahan daal diya

  const logout = () => { 
    localStorage.removeItem('token'); 
    nav('/login'); 
  };

  if (!user) return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b flex justify-between items-center px-8 py-4">
        <div className="flex items-center gap-3">
          {user.avatar_url && <img src={user.avatar_url} alt="avatar" className="w-10 h-10 rounded-full border" />}
          <div>
            <div className="font-semibold text-gray-800">{user.name}</div>
            <div className="text-sm text-gray-500">{user.email}</div>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {user.slack_token ? (
            <span className="bg-green-100 text-green-700 px-4 py-2 rounded-lg font-medium text-sm border border-green-200 flex items-center gap-2">
              Slack Connected ✅
            </span>
          ) : (
            <button 
              onClick={() => window.location.href = 'http://localhost:3001/api/slack/install'} 
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors font-medium text-sm"
            >
              Connect Slack
            </button>
          )}

          <button onClick={logout} className="flex items-center gap-1 text-sm text-red-600 hover:bg-red-50 px-3 py-2 rounded-md transition-colors font-medium">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </header>

      <main className="p-8 max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div className="flex gap-2 bg-gray-200 p-1 rounded-lg w-max">
            <button
              onClick={() => setTab('scheduled')}
              className={tab === 'scheduled' ? 'px-6 py-2 bg-white text-gray-900 font-medium shadow-sm rounded-md transition-all' : 'px-6 py-2 text-gray-600 font-medium hover:text-gray-900 rounded-md transition-all'}
            >Scheduled</button>
            <button
              onClick={() => setTab('sent')}
              className={tab === 'sent' ? 'px-6 py-2 bg-white text-gray-900 font-medium shadow-sm rounded-md transition-all' : 'px-6 py-2 text-gray-600 font-medium hover:text-gray-900 rounded-md transition-all'}
            >Sent</button>
          </div>

          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm">
             <Plus className="w-5 h-5" /> Compose New Email
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : emails.length === 0 ? (
          <div className="text-center bg-white p-10 rounded-xl border border-dashed border-gray-300 text-gray-500">
            No emails {tab} yet.
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b">
                <tr className="text-gray-600 text-sm font-medium">
                  <th className="p-4">Recipient</th>
                  <th className="p-4">Subject</th>
                  <th className="p-4">{tab === 'sent' ? 'Sent At' : 'Scheduled At'}</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {emails.map((e) => (
                  <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4 text-gray-800">{e.recipient_email}</td>
                    <td className="p-4 text-gray-600">{e.subject}</td>
                    <td className="p-4 text-gray-600">
                      {new Date(tab === 'sent' ? (e.sent_at || '') : (e.scheduled_at || '')).toLocaleString()}
                    </td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        e.status === 'sent' ? 'bg-green-100 text-green-700' : 
                        e.status === 'failed' ? 'bg-red-100 text-red-700' : 
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {e.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {showModal && <ComposeModal onClose={() => setShowModal(false)} onDone={() => { setShowModal(false); fetchEmails(); }} />}
    </div>
  );
}