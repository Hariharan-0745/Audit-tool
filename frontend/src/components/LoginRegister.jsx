import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { LogIn, UserPlus } from 'lucide-react';

const LoginRegister = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ 
    username: '', email: '', password: '', role: 'USER', 
    full_name: '', department: '', companyName: '', contactNumber: '', address: '' 
  });
  const [error, setError] = useState(null);
  const { login, register } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      if (isLogin) {
        await login(formData.email || formData.username, formData.password);
      } else {
        await register(formData);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'An error occurred');
    }
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <div className="auth-layout">
      <div className="auth-card" style={{ maxWidth: '28rem', width: '100%' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '1.5rem', color: 'var(--primary)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}>
          {isLogin ? <><LogIn /> Login</> : <><UserPlus /> Register</>}
        </h2>
        
        {error && <div style={{ padding: '10px', background: 'var(--danger)', color: 'white', borderRadius: '6px', marginBottom: '15px' }}>{error}</div>}
        
        <form onSubmit={handleSubmit}>
          {isLogin ? (
            <div className="form-group">
              <label>Email or Username</label>
              <input type="text" name="username" className="form-control" value={formData.username} onChange={handleChange} required minLength="3" />
            </div>
          ) : (
            <>
              <div className="form-group">
                <label>Email</label>
                <input type="email" name="email" className="form-control" value={formData.email} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Username</label>
                <input type="text" name="username" className="form-control" value={formData.username} onChange={handleChange} required minLength="3" />
              </div>
            </>
          )}

          <div className="form-group">
            <label>Password</label>
            <input type="password" name="password" className="form-control" value={formData.password} onChange={handleChange} required minLength="4" />
          </div>

          {!isLogin && (
            <>
              <div className="form-group">
                <label>Full Name</label>
                <input type="text" name="full_name" className="form-control" value={formData.full_name} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Role</label>
                <select name="role" className="form-control" value={formData.role} onChange={handleChange}>
                  <option value="USER">Standard User</option>
                  <option value="AUDITOR">Auditor</option>
                  <option value="VENDOR">Vendor</option>
                </select>
              </div>

              {formData.role === 'USER' && (
                <div className="form-group">
                  <label>Department</label>
                  <input type="text" name="department" className="form-control" value={formData.department} onChange={handleChange} placeholder="e.g. Engineering" />
                </div>
              )}

              {formData.role === 'VENDOR' && (
                <>
                  <div className="form-group">
                    <label>Company Name</label>
                    <input type="text" name="companyName" className="form-control" value={formData.companyName} onChange={handleChange} required />
                  </div>
                  <div className="form-group">
                    <label>Contact Number</label>
                    <input type="text" name="contactNumber" className="form-control" value={formData.contactNumber} onChange={handleChange} required />
                  </div>
                  <div className="form-group">
                    <label>Address</label>
                    <input type="text" name="address" className="form-control" value={formData.address} onChange={handleChange} required />
                  </div>
                </>
              )}
            </>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '10px' }}>
            {isLogin ? 'Sign In' : 'Sign Up'}
          </button>
        </form>
        
        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.9rem' }}>
          {isLogin ? (
            <>Don't have an account? <span style={{ color: 'var(--primary)', cursor: 'pointer', fontWeight: 'bold' }} onClick={() => setIsLogin(false)}>Register here</span></>
          ) : (
            <>Already have an account? <span style={{ color: 'var(--primary)', cursor: 'pointer', fontWeight: 'bold' }} onClick={() => setIsLogin(true)}>Login here</span></>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginRegister;
