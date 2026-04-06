import React, { useState, useEffect, useContext } from 'react';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import { Check, X, Trash2 } from 'lucide-react';

const VendorManagement = () => {
  const { user } = useContext(AuthContext);
  const [vendors, setVendors] = useState([]);
  
  useEffect(() => {
    fetchVendors();
  }, [user]);

  const fetchVendors = async () => {
    try {
      const endpoint = user.role === 'AUDITOR' ? '/vendors' : '/vendors/my-vendors';
      const res = await api.get(endpoint);
      setVendors(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleVerify = async (id, status) => {
    try {
      await api.put(`/vendors/${id}/status`, { status });
      fetchVendors();
    } catch (err) {
      alert('Failed to update vendor status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this vendor account?")) return;
    try {
      await api.delete(`/vendors/${id}`);
      fetchVendors();
    } catch (err) {
      alert('Failed to delete vendor');
    }
  };

  return (
    <div className="view-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 className="page-title">{user.role === 'AUDITOR' ? 'Vendor Management' : 'Approved Vendors'}</h2>
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Company Name</th>
              <th>Email</th>
              <th>Status</th>
              {user.role === 'AUDITOR' && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {vendors.length === 0 ? (
              <tr><td colSpan={user.role === 'AUDITOR' ? 4 : 3} style={{ textAlign: 'center' }}>No vendors found</td></tr>
            ) : (
              vendors.map(v => (
                <tr key={v._id}>
                  <td>{v.companyName || v.full_name}</td>
                  <td>{v.email}</td>
                  <td>
                    <span className={`badge badge-${v.vendorStatus === 'APPROVED' ? 'VERIFIED' : v.vendorStatus}`}>{v.vendorStatus}</span>
                  </td>
                  {user.role === 'AUDITOR' && (
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {v.vendorStatus === 'PENDING' && (
                          <>
                            <button className="btn btn-primary btn-sm" style={{ background: 'var(--success)', padding: '4px 8px' }} onClick={() => handleVerify(v._id, 'APPROVED')}>
                              <Check size={16} /> Approve
                            </button>
                            <button className="btn btn-danger btn-sm" style={{ padding: '4px 8px' }} onClick={() => handleVerify(v._id, 'REJECTED')}>
                              <X size={16} /> Reject
                            </button>
                          </>
                        )}
                        <button className="btn btn-danger btn-sm" style={{ padding: '4px 8px', background: '#dc3545' }} onClick={() => handleDelete(v._id)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default VendorManagement;
