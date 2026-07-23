import React, { useState } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';

export default function Auth({ setToken }) {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const res = await axios.post(`http://localhost:5000${endpoint}`, formData);
      
      if (isLogin) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        setToken(res.data.token);
        Swal.fire({ icon: 'success', title: 'เข้าสู่ระบบสำเร็จ', timer: 1500, showConfirmButton: false });
      } else {
        Swal.fire('สำเร็จ', 'สมัครสมาชิกเรียบร้อย กรุณาล็อกอิน', 'success');
        setIsLogin(true);
      }
    } catch (error) {
      Swal.fire('ข้อผิดพลาด', error.response?.data?.message || 'เกิดข้อผิดพลาด', 'error');
    }
  };

  return (
    <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div className="glass-panel" style={{ padding: '2rem', width: '100%', maxWidth: '400px' }}>
        <h2 className="brand-title" style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          {isLogin ? 'เข้าสู่ระบบ ESTAZOLAM AI' : 'สมัครสมาชิก'}
        </h2>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {!isLogin && (
            <input 
              type="text" placeholder="ชื่อของคุณ" required className="glass-select"
              onChange={e => setFormData({...formData, name: e.target.value})}
            />
          )}
          <input 
            type="email" placeholder="อีเมล" required className="glass-select"
            onChange={e => setFormData({...formData, email: e.target.value})}
          />
          <input 
            type="password" placeholder="รหัสผ่าน" required className="glass-select"
            onChange={e => setFormData({...formData, password: e.target.value})}
          />
          <button type="submit" className="glass-btn" style={{ marginTop: '1rem' }}>
            {isLogin ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: '1rem', cursor: 'pointer', color: '#3b82f6' }} onClick={() => setIsLogin(!isLogin)}>
          {isLogin ? 'ยังไม่มีบัญชี? สมัครสมาชิก' : 'มีบัญชีแล้ว? เข้าสู่ระบบ'}
        </p>
      </div>
    </div>
  );
}