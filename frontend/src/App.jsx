import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Send, Trash2, Cpu, Zap, Bot, User, Plus, MessageSquare, PanelLeft } from 'lucide-react';

const API_BASE = 'http://localhost:5000/api/ai';

export default function App() {
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [provider, setProvider] = useState('groq');
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const chatEndRef = useRef(null);

  // เริ่มต้นสร้าง Session ใหม่หรือดึงของเดิม
  useEffect(() => {
    fetchSessions();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchSessions = async () => {
    try {
      const res = await axios.get(`${API_BASE}/sessions`);
      setSessions(res.data);
      if (res.data.length > 0 && !currentSessionId) {
        selectSession(res.data[0]._id);
      } else if (res.data.length === 0) {
        createNewChat();
      }
    } catch (err) {
      console.error('Fetch sessions error:', err);
    }
  };

  const selectSession = async (sId) => {
    setCurrentSessionId(sId);
    try {
      const res = await axios.get(`${API_BASE}/history/${sId}`);
      setMessages(res.data);
    } catch (err) {
      console.error('Fetch history error:', err);
    }
  };

  const createNewChat = () => {
    const newId = 'session_' + Date.now();
    setCurrentSessionId(newId);
    setMessages([]);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const res = await axios.post(`${API_BASE}/chat`, {
        provider,
        message: userMsg,
        sessionId: currentSessionId
      });

      setMessages((prev) => [
        ...prev,
        { role: 'model', content: res.data.reply, provider: res.data.provider }
      ]);
      fetchSessions(); // อัปเดตรายชื่อแชตข้างๆ
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'model', content: '❌ เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSession = async (e, sId) => {
    e.stopPropagation();
    if (!confirm('ต้องการลบห้องแชตนี้ใช่ไหม?')) return;
    try {
      await axios.delete(`${API_BASE}/session/${sId}`);
      if (sId === currentSessionId) {
        createNewChat();
      }
      fetchSessions();
    } catch (err) {
      alert('ลบไม่สำเร็จ');
    }
  };

  return (
    <div className="flex h-screen w-screen bg-[#0B0C10] text-gray-100 overflow-hidden font-sans">
      
      {/* Sidebar - แท็บข้าง */}
      <div className={`${sidebarOpen ? 'w-72' : 'w-0'} transition-all duration-300 glass-box border-r border-red-900/30 flex flex-col justify-between overflow-hidden shrink-0 z-20`}>
        <div className="p-4 flex flex-col h-full">
          {/* ปุ่ม New Chat */}
          <button
            onClick={createNewChat}
            className="w-full bg-[#E10600] hover:bg-red-700 text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-red-600/30 transition-all mb-4"
          >
            <Plus size={18} /> แชตใหม่ (New Chat)
          </button>

          {/* รายการประวัติ */}
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-1">ประวัติการคุย</h2>
          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {sessions.map((s) => (
              <div
                key={s._id}
                onClick={() => selectSession(s._id)}
                className={`flex items-center justify-between p-3 rounded-xl cursor-pointer text-xs transition-all group ${
                  s._id === currentSessionId
                    ? 'bg-red-600/20 border border-red-500/50 text-white'
                    : 'text-gray-400 hover:bg-white/5 hover:text-gray-200'
                }`}
              >
                <div className="flex items-center gap-2 truncate pr-2">
                  <MessageSquare size={14} className="shrink-0 text-red-500" />
                  <span className="truncate">{s.firstMessage || 'ห้องแชตใหม่'}</span>
                </div>
                <button
                  onClick={(e) => handleDeleteSession(e, s._id)}
                  className="opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all p-1"
                  title="ลบห้องนี้"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Area */}
      <div className="flex-1 flex flex-col h-full p-4 md:p-6 overflow-hidden">
        
        {/* Header */}
        <header className="glass-box rounded-2xl p-4 flex justify-between items-center mb-4 shadow-lg shadow-red-950/20 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-xl hover:bg-white/10 text-gray-400 hover:text-white transition-all"
            >
              <PanelLeft size={20} />
            </button>
            <div>
              <h1 className="font-bold text-lg tracking-wide text-white">ESTAZOLAM AI</h1>
              <p className="text-xs text-red-400/80 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-ping"></span>
                Session: {currentSessionId.slice(-6)}
              </p>
            </div>
          </div>

          {/* Selector สลับโมเดล */}
          <div className="flex bg-black/40 p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setProvider('groq')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                provider === 'groq'
                  ? 'bg-[#E10600] text-white shadow-md shadow-red-600/30'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Zap size={14} /> Groq (Llama 3.1)
            </button>
            <button
              onClick={() => setProvider('gemini')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                provider === 'gemini'
                  ? 'bg-[#E10600] text-white shadow-md shadow-red-600/30'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Cpu size={14} /> Gemini 1.5
            </button>
          </div>
        </header>

        {/* Chat Messages Area */}
        <main className="flex-1 overflow-y-auto glass-box rounded-2xl p-4 md:p-6 mb-4 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-500 gap-2">
              <Bot size={48} className="text-red-500/40 animate-pulse" />
              <p className="text-sm">เริ่มเปิดฉากคุยในห้องนี้ได้เลยนาย!</p>
            </div>
          ) : (
            messages.map((msg, index) => (
              <div
                key={index}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role !== 'user' && (
                  <div className="w-8 h-8 rounded-lg bg-red-600/20 border border-red-500/40 flex items-center justify-center shrink-0">
                    <Bot size={18} className="text-red-500" />
                  </div>
                )}
                
                <div
                  className={`max-w-[80%] p-3.5 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#E10600] text-white rounded-tr-none shadow-md shadow-red-600/20'
                      : 'bg-white/5 border border-white/10 text-gray-200 rounded-tl-none'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-lg bg-gray-800 border border-white/10 flex items-center justify-center shrink-0">
                    <User size={18} className="text-gray-300" />
                  </div>
                )}
              </div>
            ))
          )}
          {loading && (
            <div className="flex gap-3 justify-start items-center text-xs text-red-400/80 animate-pulse">
              <Bot size={18} /> กำลังประมวลผลคำตอบ...
            </div>
          )}
          <div ref={chatEndRef} />
        </main>

        {/* Input Form */}
        <form onSubmit={handleSend} className="flex gap-2 shrink-0">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`พิมพ์คุยด้วยโมเดล (${provider.toUpperCase()})...`}
            className="flex-1 glass-box rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-red-500/80 transition-all placeholder-gray-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-[#E10600] hover:bg-red-700 text-white px-5 rounded-xl flex items-center justify-center shadow-lg shadow-red-600/30 transition-all disabled:opacity-50"
          >
            <Send size={18} />
          </button>
        </form>

      </div>
    </div>
  );
}