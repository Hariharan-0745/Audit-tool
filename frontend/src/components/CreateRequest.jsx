import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Send } from 'lucide-react';

import { AuthContext } from '../context/AuthContext';

const CreateRequest = () => {
  const { user } = React.useContext(AuthContext);
  const navigate = useNavigate();
  const [vendors, setVendors] = useState([]);
  const [formData, setFormData] = useState({
    title: '', item: '', vendor_name: '', vendor_gstin: '', amount: '', invoice_number: '', invoice_date: '', due_date: ''
  });

  useEffect(() => {
    const initData = async () => {
      try {
        const [vendorsRes] = await Promise.all([
          api.get('/vendors/my-vendors')
        ]);
        const verified = vendorsRes.data.filter(v => v.vendorStatus === 'APPROVED');
        setVendors(verified);

        // Generate smart realistic defaults
        const titles = ['Office Supplies Purchase', 'Lab Equipment Request', 'Software License Renewal', 'Consulting Services', 'Maintenance Hardware'];
        const items = ['Purchase of notebooks and stationery', 'Microscopes and safety gear', 'Annual IDE subscription', 'Q3 Technical review session', 'Replace faulty lab server hard drives'];
        const randIdx = Math.floor(Math.random() * titles.length);
        
        const defaultVendor = verified.length > 0 ? verified[Math.floor(Math.random() * verified.length)] : null;
        const today = new Date();
        const due = new Date();
        due.setDate(today.getDate() + 14);

        setFormData(prev => ({
          ...prev,
          title: titles[randIdx],
          item: items[randIdx],
          vendor_name: defaultVendor ? (defaultVendor.companyName || defaultVendor.full_name) : '',
          vendor_email: defaultVendor ? defaultVendor.email : '',
          amount: String(Math.floor(Math.random() * (5000 - 500 + 1) + 500)),
          invoice_number: `INV-${Math.floor(Math.random() * 9000) + 1000}`,
          invoice_date: today.toISOString().split('T')[0],
          due_date: due.toISOString().split('T')[0]
        }));
      } catch (err) {
        console.error(err);
      }
    };
    initData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'vendor_name') {
      const selected = vendors.find(v => (v.companyName || v.full_name) === value);
      setFormData({ ...formData, vendor_name: value, vendor_email: selected ? selected.email : '' });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/audits', { ...formData, amount: Number(formData.amount) });
      navigate('/');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create request');
    }
  };

  return (
    <div className="view-container">
      <h2 className="page-title">Create Audit Request</h2>
      
      <div className="card" style={{ maxWidth: '800px' }}>
        <form onSubmit={handleSubmit} className="grid-2">
          
          <div className="form-group" style={{ gridColumn: 'span 2' }}>
            <label>Logged-in User (Auto-filled)</label>
            <input type="text" className="form-control" value={user?.full_name || user?.username || ''} readOnly style={{ background: '#f1f5f9' }} />
          </div>

          <div className="form-group">
            <label>Request Title</label>
            <input type="text" name="title" className="form-control" value={formData.title} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label>Item Description</label>
            <input type="text" name="item" className="form-control" value={formData.item} onChange={handleChange} required />
          </div>
          
          <div className="form-group">
            <label>Select Vendor</label>
            <select name="vendor_name" className="form-control" value={formData.vendor_name} onChange={handleChange} required>
              <option value="">-- Select Verified Vendor --</option>
              {vendors.map(v => (
                <option key={v._id} value={v.companyName || v.full_name}>{v.companyName || v.full_name}</option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label>Vendor Contact Email</label>
            <input type="text" name="vendor_email" className="form-control" value={formData.vendor_email || formData.vendor_gstin} readOnly style={{ background: '#f1f5f9' }} />
          </div>
          
          <div className="form-group">
            <label>Amount (₹)</label>
            <input type="number" name="amount" className="form-control" value={formData.amount} onChange={handleChange} required min="1" step="0.01" />
          </div>
          
          <div className="form-group">
            <label>Invoice Number</label>
            <input type="text" name="invoice_number" className="form-control" value={formData.invoice_number} onChange={handleChange} required />
          </div>
          
          <div className="form-group">
            <label>Invoice Date</label>
            <input type="date" name="invoice_date" className="form-control" value={formData.invoice_date} onChange={handleChange} required />
          </div>
          
          <div className="form-group">
            <label>Due Date</label>
            <input type="date" name="due_date" className="form-control" value={formData.due_date} onChange={handleChange} required />
          </div>
          
          <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
            <button type="submit" className="btn btn-primary"><Send size={16} /> Submit Request</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateRequest;
