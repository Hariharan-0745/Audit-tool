import React, { useState, useEffect } from 'react';
import api from '../api/axios';

const RecentAudits = () => {
  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.get('/audits');
        setAudits(res.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const formatCurrency = (num) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(num || 0);
  const formatDate = (d) => new Date(d).toLocaleDateString('en-IN');

  return (
    <div className="view-container">
      <h2 className="page-title">Recent Audit Requests</h2>
      <div className="card">
        {loading ? (
          <p>Loading audits...</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Item</th>
                <th>Vendor</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {audits.length === 0 ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: '20px' }}>No audit requests found.</td></tr>
              ) : (
                audits.map(a => (
                  <tr key={a._id}>
                    <td>{a.title}</td>
                    <td>{a.item || 'N/A'}</td>
                    <td>{a.vendor_name || 'N/A'}</td>
                    <td>{formatCurrency(a.amount)}</td>
                    <td><span className={`badge badge-${a.status}`}>{a.status.replace('_', ' ')}</span></td>
                    <td>{formatDate(a.createdAt || a.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default RecentAudits;
