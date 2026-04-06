import React, { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { LayoutDashboard, FilePlus, Users, ClipboardCheck, Settings, LogOut, Clock } from 'lucide-react';

const Sidebar = () => {
  const { user, logout } = useContext(AuthContext);

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <LayoutDashboard size={24} color="var(--primary)" />
        Audit System
      </div>
      
      <div className="nav-links">
        {user?.role !== 'VENDOR' && (
          <>
            <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} end>
              <LayoutDashboard size={18} /> Dashboard
            </NavLink>
            <NavLink to="/recent-audits" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Clock size={18} /> Recent Audits
            </NavLink>
          </>
        )}
        
        {user?.role === 'VENDOR' && (
          <>
            <NavLink to="/vendor-dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={18} /> Dashboard
            </NavLink>
            <NavLink to="/vendor-audits" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <ClipboardCheck size={18} /> My Audits
            </NavLink>
            <NavLink to="/vendor-submit" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <FilePlus size={18} /> Submit Response
            </NavLink>
          </>
        )}
        
        {user?.role === 'USER' && (
          <>
            <NavLink to="/create" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <FilePlus size={18} /> Create Request
            </NavLink>
            <NavLink to="/my-vendors" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Users size={18} /> Approved Vendors
            </NavLink>
          </>
        )}

        {user?.role === 'AUDITOR' && (
          <>
            <NavLink to="/vendors" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Users size={18} /> Manage Vendors
            </NavLink>
            <NavLink to="/verify" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <ClipboardCheck size={18} /> Verify Panel
            </NavLink>
          </>
        )}
      </div>

      <div className="sidebar-bottom">
        <NavLink to="/profile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Settings size={18} /> Profile & Settings
        </NavLink>
        <button onClick={logout} className="nav-item logout-btn" style={{ width: '100%', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', color: 'var(--danger)', fontSize: '1rem', fontFamily: 'inherit' }}>
          <LogOut size={18} /> Logout
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
