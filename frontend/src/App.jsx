import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import './App.css';

const API_URL = 'http://localhost:5000/api/ai';

// Custom SweetAlert Theme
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
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(Date.now().toString());
  const [chatHistory, setChatHistory] = useState([]);
  const [input, setInput] = useState('');
  const [provider, setProvider] = useState('groq');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => { fetchSessions(); fetchHistory(currentSessionId); }, [currentSessionId]);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatHistory]);

  const fetchSessions = async () => {
    try {
      const res = await axios.get(`${API_URL}/sessions`);
      setSessions(res.data);
    } catch (error) {
      glassAlert.fire('Error', 'ไม่สามารถดึงข้อมูลแชตได้', 'error');
    }
  };

  const fetchHistory = async (id) => {
    try {
      const res = await axios.get(`${API_URL}/history/${id}`);
      setChatHistory(res.data);
    } catch (error) { console.error(error); }
  };

  const startNewChat = () => setCurrentSessionId(Date.now().toString());

  const deleteSession = async (id) => {
    const result = await glassAlert.fire({
      title: 'ลบแชต?',
      text: "ลบแล้วกู้คืนไม่ได้นะ!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ลบทิ้งเลย',
      cancelButtonText: 'ยกเลิก'
    });

    if (result.isConfirmed) {
      await axios.delete(`${API_URL}/session/${id}`);
      glassAlert.fire('Deleted!', 'ลบแชตเรียบร้อย', 'success');
      fetchSessions();
      if (currentSessionId === id) startNewChat();
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = input;
    setInput('');
    setChatHistory(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const res = await axios.post(`${API_URL}/chat`, { provider, message: userMsg, sessionId: currentSessionId });
      setChatHistory(prev => [...prev, { role: 'model', content: res.data.reply }]);
      fetchSessions();
    } catch (error) {
      glassAlert.fire('Error', 'AI ตอบกลับล้มเหลว', 'error');
    }
    setLoading(false);
  };

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar glass-panel">
        <div className="sidebar-header">
          <div>
            <p className="brand-eyebrow">AI Assistant</p>
            <h2 className="brand-title">ESTAZOLAM AI</h2>
          </div>
          <button className="new-chat-btn glass-btn" onClick={startNewChat}>＋ แชตใหม่</button>
        </div>
        <div className="session-list">
          {sessions.map(s => (
            <div key={s._id} className={`session-item ${s._id === currentSessionId ? 'active' : ''}`} onClick={() => setCurrentSessionId(s._id)}>
              <span className="session-text">{s.firstMessage?.substring(0, 24)}{s.firstMessage?.length > 24 ? '…' : ''}</span>
              <button className="delete-btn" onClick={(e) => { e.stopPropagation(); deleteSession(s._id); }} aria-label="ลบแชต">✕</button>
            </div>
          ))}
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="main-chat">
        <header className="top-bar glass-panel">
          <div>
            <p className="session-label">ช่วงแชตปัจจุบัน</p>
            <span className="session-badge">Session: {currentSessionId.slice(-6)}</span>
          </div>
          <select className="provider-select glass-select" value={provider} onChange={(e) => setProvider(e.target.value)}>
            <option value="groq">⚡ Groq</option>
            <option value="gemini">✨ Gemini</option>
          </select>
        </header>

        <div className="chat-box">
          {chatHistory.map((msg, idx) => (
            <div key={idx} className={`message-wrapper ${msg.role}`}>
              <div className={`message-bubble glass-panel ${msg.role}`}>
                {msg.role === 'model' ? (
                  <ReactMarkdown 
                    remarkPlugins={[remarkGfm]}
                    components={{
                      code({node, inline, className, children, ...props}) {
                        const match = /language-(\w+)/.exec(className || '')
                        return !inline && match ? (
                          <SyntaxHighlighter style={vscDarkPlus} language={match[1]} PreTag="div" {...props}>
                            {String(children).replace(/\n$/, '')}
                          </SyntaxHighlighter>
                        ) : (
                          <code className={className} {...props}>{children}</code>
                        )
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

        {/* Input Area */}
        <form className="input-area glass-panel" onSubmit={sendMessage}>
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder={`พิมพ์ข้อความกับ ${provider.toUpperCase()}...`} disabled={loading} />
          <button type="submit" className="send-btn" disabled={loading}>ส่ง</button>
        </form>
      </main>
    </div>
  );
}

export default App;