import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { Check, X, ShieldAlert, ShieldCheck } from 'lucide-react';

import { AuthContext } from '../context/AuthContext';

const VerifyPanel = () => {
  const { user } = React.useContext(AuthContext);
  const [searchParams] = useSearchParams();
  const statusFilter = searchParams.get('status');
  
  const [audits, setAudits] = useState([]);
  const [selectedAuditId, setSelectedAuditId] = useState('');

  useEffect(() => {
    fetchAudits();
  }, [statusFilter]);

  const fetchAudits = async () => {
    try {
      const res = await api.get('/audits');
      let data = res.data;
      if (statusFilter) {
        data = data.filter(a => a.status === statusFilter);
      }
      setAudits(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAction = async (id, action) => {
    let payload = {};
    if (action === 'reject') {
      const reason = prompt('Rejection Reason:');
      if (!reason) return;
      payload.reason = reason;
    }

    try {
      await api.put(`/audits/${id}/${action}`, payload);
      alert(`Audit ${action}ed successfully`);
      setSelectedAuditId('');
      fetchAudits();
    } catch (err) {
      alert(err.response?.data?.error || `Failed to ${action} audit`);
    }
  };

  const formatCurrency = (num) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(num || 0);

  const selectedAudit = audits.find(a => a._id === selectedAuditId);

  return (
    <div className="view-container">
      <h2 className="page-title">Verify Requests {statusFilter && `(${statusFilter.replace('_', ' ')})`}</h2>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: '15px' }}>Assigned Audits</h3>
          <div className="form-group">
            <select className="form-control" value={selectedAuditId} onChange={(e) => setSelectedAuditId(e.target.value)} size="10">
              <option value="" disabled>-- Select an Audit --</option>
              {audits.map(a => (
                <option key={a._id} value={a._id}>
                  [{a.status}] {a.title} - {formatCurrency(a.amount)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedAudit ? (
          <div className="card">
            <h3 style={{ marginBottom: '20px' }}>Audit Details: {selectedAudit.title}</h3>
            
            <div className="grid-2" style={{ marginBottom: '20px' }}>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Creator</p>
                <p style={{ fontWeight: '500' }}>{selectedAudit.creator_name}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Vendor</p>
                <p style={{ fontWeight: '500' }}>{selectedAudit.vendor_name || 'N/A'} ({selectedAudit.vendor_gstin || 'N/A'})</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Item</p>
                <p style={{ fontWeight: '500' }}>{selectedAudit.item}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Amount</p>
                <p style={{ fontWeight: '500' }}>{formatCurrency(selectedAudit.amount)}</p>
              </div>
            </div>

            <div style={{ padding: '15px', background: 'var(--bg)', borderRadius: '8px', border: '1px solid var(--border)', marginBottom: '20px' }}>
              <h4 style={{ marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                Vendor Supply Validation 
                {selectedAudit.isMatch ? 
                  <span style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '4px' }}><ShieldCheck size={18}/> MATCHED</span> : 
                  <span style={{ color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '4px' }}><ShieldAlert size={18}/> MISMATCH</span>
                }
              </h4>
              
              {selectedAudit.isMatch ? (
                <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  A matching supply record was found in the vendor's log for the amount of <strong>{formatCurrency(selectedAudit.matchedSupply.amount)}</strong> on {new Date(selectedAudit.matchedSupply.date).toLocaleDateString()}.
                </div>
              ) : (
                <div style={{ fontSize: '0.9rem', color: 'var(--danger)' }}>
                  Warning: No matching entry exists in this vendor's supply list for the requesting user, item, and amount. Automatic rejection is enforced.
                </div>
              )}
            </div>

            {selectedAudit.status === 'PENDING_REVIEW' && user.role === 'AUDITOR' && (
              <div style={{ display: 'flex', gap: '15px' }}>
                {selectedAudit.isMatch && (
                  <button className="btn btn-primary" style={{ background: 'var(--success)' }} onClick={() => handleAction(selectedAudit._id, 'approve')}>
                    <Check size={18} /> Approve Request
                  </button>
                )}
                <button className="btn btn-primary" style={{ background: 'var(--danger)' }} onClick={() => handleAction(selectedAudit._id, 'reject')}>
                  <X size={18} /> Reject Request
                </button>
              </div>
            )}
            
            {selectedAudit.status !== 'PENDING_REVIEW' && (
              <div style={{ padding: '10px', background: '#e2e8f0', borderRadius: '6px', textAlign: 'center', fontWeight: 'bold' }}>
                This audit has already been {selectedAudit.status.toLowerCase()}.
              </div>
            )}
          </div>
        ) : (
          <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            Select an audit from the list to view details and perform validation.
          </div>
        )}
      </div>
    </div>
  );
};

export default VerifyPanel;
