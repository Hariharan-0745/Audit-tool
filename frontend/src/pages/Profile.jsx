import React, { useContext, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../api/axios';

const Profile = () => {
    const { user, updateUser } = useContext(AuthContext);
    
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        full_name: user?.full_name || '',
        username: user?.username || ''
    });
    
    const [message, setMessage] = useState(null);
    const [error, setError] = useState(null);

    if (!user) return <div>Loading Profile...</div>;

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSave = async () => {
        try {
            setError(null);
            setMessage(null);
            const res = await api.put('/auth/update-profile', formData);
            
            // Sync context securely without a hard reload
            updateUser(res.data);
            localStorage.setItem('token', res.data.token);
            
            setMessage('Profile successfully updated!');
            setIsEditing(false);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to update profile');
        }
    };

    return (
        <div className="view-container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 className="page-title">Profile & Settings</h2>
                {!isEditing ? (
                    <button className="btn btn-primary" onClick={() => setIsEditing(true)}>Edit Profile</button>
                ) : (
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button className="btn btn-secondary" onClick={() => {
                            setIsEditing(false);
                            setFormData({ full_name: user.full_name, username: user.username });
                            setError(null);
                        }}>Cancel</button>
                        <button className="btn btn-primary" onClick={handleSave}>Save Changes</button>
                    </div>
                )}
            </div>
            
            {message && <div style={{ padding: '10px', background: 'var(--success)', color: 'white', borderRadius: '5px', marginBottom: '15px' }}>{message}</div>}
            {error && <div style={{ padding: '10px', background: 'var(--danger)', color: 'white', borderRadius: '5px', marginBottom: '15px' }}>{error}</div>}

            <div className="card" style={{ maxWidth: '600px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    
                    {/* Read-only Global Attributes */}
                    <div>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Account Role / Status</p>
                        <p style={{ fontWeight: '600', padding: '10px 0' }}>
                            <span className={`badge badge-${user.role === 'VENDOR' ? (user.vendorStatus === 'APPROVED' ? 'VERIFIED' : 'PENDING') : 'VERIFIED'}`}>
                                {user.role} {user.vendorStatus ? `(${user.vendorStatus})` : ''}
                            </span>
                        </p>
                    </div>
                    <div>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '6px' }}>Primary Email</p>
                        <input type="text" className="form-control" value={user.email} readOnly style={{ background: '#f1f5f9', color: '#64748b' }} />
                    </div>

                    {/* Editable Attributes */}
                    <div className="form-group">
                        <label style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Account Username</label>
                        {isEditing ? (
                            <input type="text" name="username" className="form-control" value={formData.username} onChange={handleChange} required />
                        ) : (
                            <p style={{ fontWeight: '600', padding: '10px 0' }}>{user.username}</p>
                        )}
                    </div>
                    <div className="form-group">
                        <label style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Full Name</label>
                        {isEditing ? (
                            <input type="text" name="full_name" className="form-control" value={formData.full_name} onChange={handleChange} required />
                        ) : (
                            <p style={{ fontWeight: '600', padding: '10px 0' }}>{user.full_name}</p>
                        )}
                    </div>

                    {/* Conditional Extended Attributes (Read-only) */}
                    {user.role === 'VENDOR' && (
                        <>
                        <div>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '6px' }}>Company Name</p>
                            <input type="text" className="form-control" value={user.companyName} readOnly style={{ background: '#f1f5f9', color: '#64748b' }} />
                        </div>
                        <div>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '6px' }}>Contact Number</p>
                            <input type="text" className="form-control" value={user.contactNumber || 'Not provided'} readOnly style={{ background: '#f1f5f9', color: '#64748b' }} />
                        </div>
                        <div style={{ gridColumn: 'span 2' }}>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '6px' }}>Business Address</p>
                            <input type="text" className="form-control" value={user.address || 'Not provided'} readOnly style={{ background: '#f1f5f9', color: '#64748b' }} />
                        </div>
                        </>
                    )}
                    
                    {user.role === 'USER' && (
                        <div>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '6px' }}>Department</p>
                            <input type="text" className="form-control" value={user.department || 'Not provided'} readOnly style={{ background: '#f1f5f9', color: '#64748b' }} />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Profile;
