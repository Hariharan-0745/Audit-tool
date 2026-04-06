import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../api/axios';
import { FileText, Clock, CheckCircle, XCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [audits, setAudits] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, totalSpend: 0 });
  const [systemStats, setSystemStats] = useState({ users: 0, vendors: 0 });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [res, statsRes] = await Promise.all([
        api.get('/audits'),
        api.get('/stats')
      ]);
      setAudits(res.data);
      if (statsRes.data) {
        setSystemStats({ users: statsRes.data.users, vendors: statsRes.data.vendors });
      }
      
      const aData = res.data;
      setStats({
        total: aData.length,
        pending: aData.filter(a => a.status === 'PENDING_REVIEW').length,
        approved: aData.filter(a => a.status === 'VERIFIED').length,
        rejected: aData.filter(a => a.status === 'REJECTED').length,
        totalSpend: aData.filter(a => a.status === 'VERIFIED').reduce((acc, curr) => acc + (curr.amount || 0), 0)
      });
    } catch (error) {
      console.error(error);
    }
  };

  const handleCardClick = (statusFilter) => {
    navigate(`/verify?status=${statusFilter}`);
  };

  const formatCurrency = (num) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(num || 0);
  const formatDate = (d) => new Date(d).toLocaleDateString('en-IN');

  const barData = [
    { name: 'Pending', count: stats.pending },
    { name: 'Approved', count: stats.approved },
    { name: 'Rejected', count: stats.rejected }
  ];

  const pieData = [
    { name: 'Pending Review', value: stats.pending },
    { name: 'Verified', value: stats.approved },
    { name: 'Rejected', value: stats.rejected }
  ];

  const COLORS = ['#f59e0b', '#10b981', '#ef4444'];

  return (
    <div className="view-container">
      <h2 className="page-title">Dashboard Overview</h2>
      
      <div className="grid-2" style={{ marginBottom: '20px' }}>
        <div className="stat-card" style={{ background: '#f8fafc', border: '1px solid #cbd5e1' }}>
          <div className="stat-info">
            <span className="label">Registered System Users</span>
            <span className="value" style={{ color: 'var(--primary)' }}>{systemStats.users}</span>
          </div>
        </div>
        <div className="stat-card" style={{ background: '#f8fafc', border: '1px solid #cbd5e1' }}>
          <div className="stat-info">
            <span className="label">Registered Verified Vendors</span>
            <span className="value" style={{ color: 'var(--primary)' }}>{systemStats.vendors}</span>
          </div>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: '30px' }}>
        <div className="stat-card">
          <div className="stat-icon"><FileText /></div>
          <div className="stat-info">
            <span className="label">Total Audits</span>
            <span className="value">{stats.total}</span>
          </div>
        </div>
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => handleCardClick('PENDING_REVIEW')}>
          <div className="stat-icon" style={{ color: 'var(--warning)', background: '#fef3c7' }}><Clock /></div>
          <div className="stat-info">
            <span className="label">Pending Review</span>
            <span className="value">{stats.pending}</span>
          </div>
        </div>
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => handleCardClick('VERIFIED')}>
          <div className="stat-icon" style={{ color: 'var(--success)', background: '#d1fae5' }}><CheckCircle /></div>
          <div className="stat-info">
            <span className="label">Approved</span>
            <span className="value">{stats.approved}</span>
          </div>
        </div>
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => handleCardClick('REJECTED')}>
          <div className="stat-icon" style={{ color: 'var(--danger)', background: '#fee2e2' }}><XCircle /></div>
          <div className="stat-info">
            <span className="label">Rejected</span>
            <span className="value">{stats.rejected}</span>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '30px' }}>
        <div className="card">
          <h3 style={{ marginBottom: '15px' }}>Request Distribution</h3>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={barData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        <div className="card">
          <h3 style={{ marginBottom: '15px' }}>Status Overview & Spend</h3>
          <div style={{ width: '100%', height: 200 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ textAlign: 'center', marginTop: '15px' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Total Approved Spend</span>
            <h2 style={{ color: 'var(--success)' }}>{formatCurrency(stats.totalSpend)}</h2>
          </div>
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
