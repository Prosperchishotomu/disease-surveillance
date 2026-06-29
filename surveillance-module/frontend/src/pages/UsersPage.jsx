import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import { ICONS } from '../constants/icons';

const UsersPage = () => {
  const [personnel, setPersonnel] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get('/users');
      setPersonnel(response.data || []);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete ${name}?`)) {
      try {
        await apiClient.request(`/users/${id}`, { method: 'DELETE' });
        setPersonnel(prev => prev.filter(p => p.id !== id));
      } catch (err) {
        alert(err.message || 'Failed to delete user');
      }
    }
  };

  const handleToggleStatus = async (user) => {
    try {
      await apiClient.request(`/users/${user.id}`, { 
        method: 'PATCH',
        body: JSON.stringify({ isActive: !user.isActive })
      });
      setPersonnel(prev => prev.map(p => p.id === user.id ? { ...p, isActive: !p.isActive } : p));
    } catch (err) {
      alert(err.message || 'Failed to update user status');
    }
  };

  const filtered = personnel.filter(p => 
    (p.name || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
    (p.region || p.facility || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.role || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="users-page" style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '24px', color: 'var(--color-text)', marginBottom: '8px' }}>Personnel Registry</h1>
          <p style={{ color: 'var(--color-text-muted)' }}>Manage authorized health workers and district officers.</p>
        </div>
        <button 
          onClick={() => alert("Registration can be performed from the mobile app's Admin Panel.")}
          style={{ 
            background: 'var(--color-primary)', 
            color: 'white', 
            border: 'none', 
            padding: '10px 20px', 
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '600'
          }}
        >
          {ICONS.add} Add Personnel
        </button>
      </div>

      <div style={{ 
        background: 'var(--color-surface)', 
        borderRadius: '12px', 
        padding: '24px',
        boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
      }}>
        <div style={{ marginBottom: '20px' }}>
          <input 
            type="text" 
            placeholder="Search by name, role, or region..." 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              maxWidth: '400px',
              padding: '10px 16px',
              borderRadius: '8px',
              border: '1px solid var(--color-border)',
              background: 'var(--color-bg)',
              color: 'var(--color-text)'
            }}
          />
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>
            Loading personnel...
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--color-border)', color: 'var(--color-text-muted)' }}>
                  <th style={{ padding: '12px 16px', fontWeight: '600' }}>Name</th>
                  <th style={{ padding: '12px 16px', fontWeight: '600' }}>Role</th>
                  <th style={{ padding: '12px 16px', fontWeight: '600' }}>Facility / Region</th>
                  <th style={{ padding: '12px 16px', fontWeight: '600' }}>Status</th>
                  <th style={{ padding: '12px 16px', fontWeight: '600' }}>Last Active</th>
                  <th style={{ padding: '12px 16px', fontWeight: '600' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(person => (
                  <tr key={person.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '16px', fontWeight: '600', color: 'var(--color-text)' }}>{person.name}</td>
                    <td style={{ padding: '16px', color: 'var(--color-text-muted)' }}>{person.role}</td>
                    <td style={{ padding: '16px', color: 'var(--color-text-muted)' }}>{person.facility || person.district || person.region}</td>
                    <td style={{ padding: '16px' }}>
                      <button 
                        onClick={() => handleToggleStatus(person)}
                        style={{ 
                          background: person.isActive ? 'rgba(46, 204, 113, 0.1)' : 'rgba(231, 76, 60, 0.1)',
                          color: person.isActive ? '#27ae60' : '#c0392b',
                          border: 'none',
                          padding: '4px 10px',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: '700',
                          cursor: 'pointer'
                        }}
                      >
                        {person.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td style={{ padding: '16px', color: 'var(--color-text-muted)', fontSize: '14px' }}>
                      {person.lastActivity ? new Date(person.lastActivity).toLocaleString() : 'Never'}
                    </td>
                    <td style={{ padding: '16px' }}>
                      <button 
                        onClick={() => handleDelete(person.id, person.name)}
                        style={{ 
                          background: 'none', border: 'none', color: '#c0392b', cursor: 'pointer', fontWeight: '600'
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>
                      No personnel found matching your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default UsersPage;
