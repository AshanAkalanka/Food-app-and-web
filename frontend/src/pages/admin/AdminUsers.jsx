import { Search, ShieldCheck, UserRound, Users, UsersRound } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import CustomDropdown from '../../components/CustomDropdown'
import api from '../../services/api'

export default function AdminUsers() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('all')
  const [error, setError] = useState('')

  const loadUsers = async () => {
    try { const response = await api.get('/admin/users'); setUsers(response.data); setError('') }
    catch (requestError) { setError(requestError.response?.data?.message || 'Could not load customers.') }
    finally { setLoading(false) }
  }

  useEffect(() => {
    let active = true
    api.get('/admin/users')
      .then((response) => { if (active) setUsers(response.data) })
      .catch((requestError) => active && setError(requestError.response?.data?.message || 'Could not load customers.'))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  const filteredUsers = useMemo(() => {
    const term = query.toLowerCase().trim()
    return users.filter((user) => (!term || `${user.name} ${user.email}`.toLowerCase().includes(term)) && (role === 'all' || user.role === role))
  }, [users, query, role])

  const toggleRole = async (selectedUser) => {
    const newRole = selectedUser.role === 'Admin' ? 'Customer' : 'Admin'
    if (!window.confirm(`Change ${selectedUser.name} to ${newRole}?`)) return
    try {
      await api.put(`/admin/users/${selectedUser.id}/role`, newRole, { headers: { 'Content-Type': 'application/json' } })
      await loadUsers()
    } catch (requestError) { setError(requestError.response?.data?.message || 'Could not update this role.') }
  }

  if (loading) return <div className="admin-loading"><span className="loader" />Loading customers…</div>

  return (
    <div className="admin-page">
      <div className="admin-page-heading"><div><p className="admin-eyebrow">People & access</p><h1>Customers</h1><p>Review customer activity and manage administrator access carefully.</p></div></div>
      {error && <div className="admin-alert error">{error}<button type="button" onClick={loadUsers}>Try again</button></div>}
      <div className="admin-toolbar">
        <label className="admin-search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or email…" aria-label="Search customers" /></label>
        <div style={{ minWidth: '180px' }}>
          <CustomDropdown
            value={role}
            onChange={(e, val) => setRole(val)}
            ariaLabel="Filter by role"
            options={[
              { value: 'all', label: 'All roles', icon: Users },
              { value: 'Customer', label: 'Customers', icon: UserRound },
              { value: 'Admin', label: 'Administrators', icon: ShieldCheck },
            ]}
          />
        </div>
        <span>{filteredUsers.length} people</span>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table responsive-table users-table">
          <thead><tr><th>Person</th><th>Joined</th><th>Orders</th><th>Role</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
          <tbody>{filteredUsers.map((user) => (
            <tr key={user.id}>
              <td data-label="Person"><div className="person-cell"><span>{user.name.slice(0, 1).toUpperCase()}</span><div><strong>{user.name}</strong><small>{user.email}</small></div></div></td>
              <td data-label="Joined">{new Date(user.createdAt).toLocaleDateString()}</td>
              <td data-label="Orders"><strong>{user.orderCount}</strong></td>
              <td data-label="Role"><span className={`soft-badge ${user.role === 'Admin' ? 'accent' : 'neutral'}`}>{user.role === 'Admin' ? <ShieldCheck size={13} /> : <UserRound size={13} />}{user.role}</span></td>
              <td data-label="Actions"><button className="admin-btn admin-btn-ghost admin-btn-sm" type="button" onClick={() => toggleRole(user)} disabled={user.id === currentUser?.id}>{user.role === 'Admin' ? 'Make customer' : 'Make admin'}</button></td>
            </tr>
          ))}</tbody>
        </table>
        {!filteredUsers.length && <div className="admin-inline-empty"><UsersRound size={30} /><strong>No people found</strong><span>Try a different search or role filter.</span></div>}
      </div>
    </div>
  )
}
