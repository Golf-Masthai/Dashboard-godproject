import React, { useState } from 'react';
import { Lock, LogIn, AlertCircle } from 'lucide-react';

export default function Login({ onLogin }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    // เปลี่ยนรหัสผ่านตรงนี้ได้เลย (เปลี่ยนจาก god2026 เป็นรหัสที่คุณต้องการ)
    if (password === 'godproject2026') {
      onLogin();
    } else {
      setError('รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="login-icon">
            <Lock size={32} color="white" />
          </div>
          <h2>G.O.D. Project 2026</h2>
          <p>เข้าสู่ระบบเพื่อดูข้อมูลแดชบอร์ด</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="input-group">
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              placeholder="กรอกรหัสผ่าน"
              autoFocus
            />
          </div>

          {error && (
            <div className="error-message">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <button type="submit" className="login-button">
            เข้าสู่ระบบ <LogIn size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
