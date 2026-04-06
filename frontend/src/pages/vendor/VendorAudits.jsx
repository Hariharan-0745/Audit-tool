import React, { useState, useEffect } from 'react';
import api from '../../api/axios';

const VendorAudits = () => {
  const [audits, setAudits] = useState([]);

  useEffect(() => {
    fetchAudits();
  }, []);

  const fetchAudits = async () => {
    try {
      const res = await api.get('/vendor/audits');
      setAudits(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="view-container">
      <h2 className="page-title">My Audits</h2>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Item</th>
              <th>Amount (₹)</th>
              <th>Requested By</th>
              <th>Status</th>
              <th>Review Notes</th>
            </tr>
          </thead>
          <tbody>
            {audits.length === 0 ? (
              <tr><td colSpan="6" style={{ textAlign: 'center' }}>No assigned audits found</td></tr>
            ) : (
              audits.map(a => (
                <tr key={a._id}>
                  <td>{a.title}</td>
                  <td>{a.item}</td>
                  <td>{a.amount}</td>
                  <td>{a.created_by?.full_name || 'Unknown'}</td>
                  <td>
                    <span className={`badge badge-${a.status === 'VERIFIED' ? 'VERIFIED' : a.status === 'PENDING_REVIEW' ? 'PENDING' : 'REJECTED'}`}>
                      {a.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td>{a.admin_notes || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default VendorAudits;
