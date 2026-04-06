import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../../context/AuthContext';
import api from '../../api/axios';

const VendorDashboard = () => {
    const { user } = useContext(AuthContext);
    const [stats, setStats] = useState({ totalAssigned: 0, pending: 0, approved: 0, rejected: 0 });

    useEffect(() => {
        api.get(`/vendor/dashboard`)
            .then(res => setStats(res.data))
            .catch(err => console.error(err));
    }, []);

    return (
        <div className="view-container">
            <h2 className="page-title">Vendor Dashboard</h2>
            
            {user.vendorStatus === 'PENDING' && (
                <div style={{ padding: '15px', background: '#fff3cd', color: '#856404', borderRadius: '8px', marginBottom: '20px' }}>
                    <strong>Account Pending Approval:</strong> Your vendor account is currently under review by our administration team. Some features may be restricted.
                </div>
            )}
            
            <div className="dashboard-grid">
                <div className="stat-card">
                    <h3>Total Assigned Audits</h3>
                    <div className="value">{stats.totalAssigned}</div>
                </div>
                <div className="stat-card">
                    <h3>Pending Review</h3>
                    <div className="value" style={{color: 'var(--warning)'}}>{stats.pending}</div>
                </div>
                <div className="stat-card">
                    <h3>Approved</h3>
                    <div className="value" style={{color: 'var(--success)'}}>{stats.approved}</div>
                </div>
                <div className="stat-card">
                    <h3>Rejected</h3>
                    <div className="value" style={{color: 'var(--danger)'}}>{stats.rejected}</div>
                </div>
            </div>
        </div>
    );
};

export default VendorDashboard;
