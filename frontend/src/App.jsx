import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import './App.css';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const API_URL = `${BASE_URL}/ai`;
const AUTH_URL = `${BASE_URL}/auth`;
const THEME_STORAGE_KEY = 'estazolam-ai-theme';


axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const glassAlert = Swal.mixin({
  background: 'rgba(255, 255, 255, 0.9)',
  color: '#0f172a',
  customClass: {
    popup: 'glass-popup',
    confirmButton: 'glass-btn-confirm',
    cancelButton: 'glass-btn-cancel'
  },
  buttonsStyling: false
});

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'));
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [errorMessage, setErrorMessage] = useState('');

  
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(Date.now().toString());
  const [chatHistory, setChatHistory] = useState([]);
  const [input, setInput] = useState('');
  const [provider, setProvider] = useState('groq');
  const [loading, setLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); 
  
  const [themeMode, setThemeMode] = useState(() => {
    if (typeof window === 'undefined') return 'sky';
    return window.localStorage.getItem(THEME_STORAGE_KEY) || 'sky';
  });
  
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    }
  }, [themeMode]);

  useEffect(() => {
    if (!token) {
      setSessions([]);
      setChatHistory([]);
      return;
    }
    fetchSessions();
    fetchHistory(currentSessionId);
  }, [currentSessionId, token]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatHistory]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    try {
      const endpoint = isLoginMode ? '/login' : '/register';
      const res = await axios.post(`${AUTH_URL}${endpoint}`, authForm);

      if (isLoginMode) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        setToken(res.data.token);
        setUser(res.data.user);
        setCurrentSessionId(Date.now().toString());
      } else {
        glassAlert.fire('สำเร็จ', 'สมัครสมาชิกเรียบร้อย กรุณาล็อกอิน', 'success');
        setIsLoginMode(true);
        setAuthForm({ ...authForm, password: '' });
      }
    } catch (error) {
      setErrorMessage(error.response?.data?.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setAuthForm({ name: '', email: '', password: '' });
    setIsSidebarOpen(false);
  };

  const fetchSessions = async () => {
    try {
      const res = await axios.get(`${API_URL}/sessions`);
      setSessions(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      if (error.response?.status === 401) handleLogout();
    }
  };

  const fetchHistory = async (id) => {
    if (!id) return;
    try {
      const res = await axios.get(`${API_URL}/history/${id}`);
      setChatHistory(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error('Failed to load chat history:', error);
    }
  };

  const startNewChat = () => {
    setCurrentSessionId(Date.now().toString());
    setChatHistory([]);
    setIsSidebarOpen(false); 
  };

  const deleteSession = async (id) => {
    const result = await glassAlert.fire({
      title: 'ลบแชท?',
      text: 'ลบแล้วกู้คืนไม่ได้เด้อ!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ลบทิ้งเลย',
      cancelButtonText: 'ยกเลิก'
    });

    if (result.isConfirmed) {
      try {
        await axios.delete(`${API_URL}/session/${id}`);
        glassAlert.fire('Deleted!', 'ลบแชตเรียบร้อย', 'success');
        fetchSessions();
        if (currentSessionId === id) startNewChat();
      } catch (error) {
        glassAlert.fire('Error', 'ไม่สามารถลบแชทได้', 'error');
      }
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || !token) return;

    const userMsg = input;
    const optimisticHistory = [...chatHistory, { role: 'user', content: userMsg }];
    setInput('');
    setChatHistory(optimisticHistory);
    setLoading(true);

    try {
      const res = await axios.post(`${API_URL}/chat`, { 
        provider, 
        message: userMsg, 
        sessionId: currentSessionId 
      });
      setChatHistory([...optimisticHistory, { role: 'model', content: res.data.reply }]);
      fetchSessions();
    } catch (error) {
      glassAlert.fire('Error', 'AI ตอบกลับล้มเหลว', 'error');
      setChatHistory(optimisticHistory.slice(0, -1));
    }
    setLoading(false);
  };

  const themeButtons = [
    { mode: 'sky', label: '☁️ Sky' },
    { mode: 'midnight', label: '🌙 Midnight' }
  ];

  return (
    <div className={`app-shell ${themeMode}`}>
      {!token ? (
        <div className="lock-screen">
          <div className="lock-card glass-panel">
            <div className="lock-header">
              <p className="brand-eyebrow">Protected Access</p>
              <h1 className="lock-title">{isLoginMode ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}</h1>
              <p className="lock-subtitle">AI ที่โคตรกวนตีน</p>
            </div>

            <div className="theme-toggle">
              {themeButtons.map(item => (
                <button
                  key={item.mode}
                  type="button"
                  className={`theme-pill ${themeMode === item.mode ? 'active' : ''}`}
                  onClick={() => setThemeMode(item.mode)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {!isLoginMode && (
                <input
                  className="account-input glass-select"
                  type="text"
                  placeholder="ชื่อแสดงผลของคุณ"
                  required
                  value={authForm.name}
                  onChange={(e) => setAuthForm({...authForm, name: e.target.value})}
                />
              )}
              <input
                className="account-input glass-select"
                type="email"
                placeholder="อีเมล"
                required
                value={authForm.email}
                onChange={(e) => setAuthForm({...authForm, email: e.target.value})}
              />
              <input
                className="account-input glass-select"
                type="password"
                placeholder="รหัสผ่าน"
                required
                value={authForm.password}
                onChange={(e) => setAuthForm({...authForm, password: e.target.value})}
              />
              
              {errorMessage && <p style={{ color: '#ef4444', fontSize: '0.9rem', textAlign: 'center', margin: 0 }}>{errorMessage}</p>}

              <button type="submit" className="glass-btn" style={{ padding: '0.9rem', fontSize: '1rem' }}>
                {isLoginMode ? 'เข้าสู่ระบบ' : 'สร้างบัญชี'}
              </button>
            </form>

            <div className="auth-actions" style={{ marginTop: '1.2rem' }}>
              <button 
                type="button" 
                className="ghost-btn" 
                onClick={() => { setIsLoginMode(!isLoginMode); setErrorMessage(''); }}
                style={{ background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', width: '100%' }}
              >
                {isLoginMode ? 'ยังไม่มีบัญชี? สมัครสมาชิก' : 'มีบัญชีแล้ว? กลับไปเข้าสู่ระบบ'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="app-container">
          {}
          {isSidebarOpen && <div className="sidebar-overlay" onClick={() => setIsSidebarOpen(false)} />}

          {}
          <aside className={`sidebar glass-panel ${isSidebarOpen ? 'open' : ''}`}>
            <div className="sidebar-header">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p className="brand-eyebrow">Assistant</p>
                  <h2 className="brand-title">ZOLAM AI</h2>
                </div>
                {}
                <button className="mobile-close-btn" onClick={() => setIsSidebarOpen(false)}>✕</button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', color: '#1e3a8a', fontWeight: '600' }}>👤 {user?.name}</span>
                <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '500' }}>
                  ออกจากระบบ
                </button>
              </div>
              <button className="new-chat-btn glass-btn" onClick={startNewChat} style={{ marginTop: '0.8rem' }}>＋ แชตใหม่</button>
            </div>

            <div className="session-list">
              {sessions.map(s => (
                <div 
                  key={s._id} 
                  className={`session-item ${s._id === currentSessionId ? 'active' : ''}`} 
                  onClick={() => {
                    setCurrentSessionId(s._id);
                    setIsSidebarOpen(false); 
                  }}
                >
                  <span className="session-text">{s.firstMessage?.substring(0, 24)}{s.firstMessage?.length > 24 ? '…' : ''}</span>
                  <button className="delete-btn" onClick={(e) => { e.stopPropagation(); deleteSession(s._id); }} aria-label="ลบแชท">✕</button>
                </div>
              ))}
            </div>
          </aside>

          {}
          <main className="main-chat">
            <header className="top-bar glass-panel">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                {}
                <button className="mobile-menu-btn" onClick={() => setIsSidebarOpen(true)}>☰</button>
                <div>
                  <p className="session-label">แชทปัจจุบัน</p>
                  <span className="session-badge">Session: {currentSessionId.slice(-6)}</span>
                </div>
              </div>

              <select className="provider-select glass-select" value={provider} onChange={(e) => setProvider(e.target.value)}>
                <option value="groq">Groq</option>
                <option value="gemini">Gemini</option>
              </select>
            </header>

            <div className="chat-box">
              {chatHistory.length === 0 && !loading && (
                <div style={{ textAlign: 'center', color: '#64748b', marginTop: '2rem' }}>
                  <h3>เริ่มการสนทนาใหม่</h3>
                  <p>พิมพ์ข้อความด้านล่างเพื่อเริ่มเเชท</p>
                </div>
              )}
              {chatHistory.map((msg, idx) => (
                <div key={idx} className={`message-wrapper ${msg.role}`}>
                  <div className={`message-bubble glass-panel ${msg.role}`}>
                    {msg.role === 'model' ? (
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          code({ node, inline, className, children, ...props }) {
                            const match = /language-(\w+)/.exec(className || '');
                            return !inline && match ? (
                              <SyntaxHighlighter style={vscDarkPlus} language={match[1]} PreTag="div" {...props}>
                                {String(children).replace(/\n$/, '')}
                              </SyntaxHighlighter>
                            ) : (
                              <code className={className} {...props}>{children}</code>
                            );
                          }
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="message-wrapper model">
                  <div className="message-bubble glass-panel model typing">
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {}
            <form className="input-area glass-panel" onSubmit={sendMessage}>
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder={`กำลังเเชทกับ ${provider.toUpperCase()}...`} disabled={loading} />
              <button type="submit" className="send-btn" disabled={loading}>ส่ง</button>
            </form>
          </main>
        </div>
      )}
    </div>
  );
}

export default App;