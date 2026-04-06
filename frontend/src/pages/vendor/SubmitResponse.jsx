import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { Send } from 'lucide-react';

const SubmitResponse = () => {
  const [audits, setAudits] = useState([]);
  const [formData, setFormData] = useState({ auditId: '', responseText: '' });
  const [message, setMessage] = useState('');

  useEffect(() => {
    // Only show pending audits
    api.get('/vendor/audits')
      .then(res => setAudits(res.data.filter(a => a.status === 'PENDING_REVIEW')))
      .catch(err => console.error(err));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      await api.post('/vendor/submit-response', formData);
      setMessage('Response submitted successfully.');
      setFormData({ auditId: '', responseText: '' });
    } catch (err) {
      setMessage('Error submitting response.');
    }
  };

  return (
    <div className="view-container">
      <h2 className="page-title">Submit Response</h2>
      
      <div className="card" style={{ maxWidth: '600px' }}>
        {message && <div style={{ padding: '10px', background: message.includes('Error') ? 'var(--danger)' : 'var(--success)', color: 'white', borderRadius: '6px', marginBottom: '15px' }}>{message}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select Audit Request</label>
            <select className="form-control" value={formData.auditId} onChange={e => setFormData({...formData, auditId: e.target.value})} required>
              <option value="">-- Select Pending Audit --</option>
              {audits.map(a => (
                <option key={a._id} value={a._id}>{a.title} - {a.item} (₹{a.amount})</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Your Response / Compliance Data</label>
            <textarea 
               className="form-control" 
               rows="5"
               placeholder="Enter required audit responses or compliance updates..."
               value={formData.responseText} 
               onChange={e => setFormData({...formData, responseText: e.target.value})} 
               required 
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
            <button type="submit" className="btn btn-primary"><Send size={16} /> Submit</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SubmitResponse;
