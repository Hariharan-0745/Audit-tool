import React from 'react';

const Navbar = () => {
  return (
    <div className="navbar">
      <div className="search-bar">
        {/* Can implement search later */}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
         <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', paddingRight: '15px' }}>Auditing Dashboard Portal</p>
      </div>
    </div>
  );
};

export default Navbar;
