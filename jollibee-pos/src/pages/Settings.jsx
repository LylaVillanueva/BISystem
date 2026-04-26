import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import {
  currentEmployee,
  getBusinessSettings,
  saveBusinessSettings,
} from '../lib/posHelpers'

const RED = '#ef000f'
const RED_DARK = '#b91c1c'
const RED_SOFT = '#fff1f2'
const GREEN = '#16a34a'
const GREEN_SOFT = '#dcfce7'
const BLUE = '#2563eb'
const BLUE_SOFT = '#dbeafe'
const PANEL = '#ffffff'
const PAGE = '#f5f6f8'
const BORDER = '#e5e7eb'
const TEXT = '#111827'
const MUTED = '#6b7280'

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'A'
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('')
}

function fmtDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  })
}

function SummaryCard({ label, value, accent = RED, valueColor = TEXT }) {
  return (
    <div
      style={{
        background: PANEL,
        border: `1px solid ${BORDER}`,
        borderLeft: `4px solid ${accent}`,
        borderRadius: 18,
        padding: '22px 24px',
        boxShadow: '0 6px 16px rgba(0,0,0,.04)',
      }}
    >
      <div style={{ color: MUTED, fontSize: 14, marginBottom: 8, fontWeight: 600 }}>{label}</div>
      <div style={{ color: valueColor, fontWeight: 900, fontSize: 22, lineHeight: 1.1 }}>{value}</div>
    </div>
  )
}

function Badge({ children, tone = 'neutral' }) {
  const tones = {
    neutral: { bg: '#f3f4f6', color: '#374151' },
    red: { bg: RED_SOFT, color: RED_DARK },
    green: { bg: GREEN_SOFT, color: '#166534' },
    blue: { bg: BLUE_SOFT, color: '#1d4ed8' },
  }
  const current = tones[tone] || tones.neutral

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '6px 12px',
        borderRadius: 999,
        fontWeight: 700,
        fontSize: 13,
        background: current.bg,
        color: current.color,
      }}
    >
      {children}
    </span>
  )
}

function getFallbackSessionUser() {
  const keys = [
    'currentEmployee',
    'employeeSession',
    'employee_session',
    'pos_user',
    'pos_session',
    'sessionUser',
    'authUser',
    'user',
  ]

  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key) || sessionStorage.getItem(key)
      if (!raw) continue
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') return parsed
    } catch (_) {}
  }

  return null
}

async function signOutEverywhere() {
  try {
    await supabase?.auth?.signOut?.()
  } catch (_) {}

  const keys = [
    'currentEmployee',
    'employeeSession',
    'employee_session',
    'pos_user',
    'pos_session',
    'sessionUser',
    'authUser',
    'user',
    'token',
    'access_token',
    'refresh_token',
  ]

  for (const key of keys) {
    try { localStorage.removeItem(key) } catch (_) {}
    try { sessionStorage.removeItem(key) } catch (_) {}
  }
}

export default function Settings() {
  const [settings, setSettings] = useState(getBusinessSettings())
  const [current, setCurrent] = useState(currentEmployee() || getFallbackSessionUser())
  const [profile, setProfile] = useState(null)
  const [role, setRole] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')

  async function loadProfile() {
    setLoading(true)
    setError('')

    try {
      const sessionUser = currentEmployee() || getFallbackSessionUser()
      setCurrent(sessionUser)

      if (!sessionUser?.employee_id) {
        setProfile(null)
        setRole(null)
        return
      }

      const employeeResult = await supabase
        .from('employees')
        .select('id, role_id, name, email, phone, is_active, created_at')
        .eq('id', sessionUser.employee_id)
        .maybeSingle()

      if (employeeResult.error) throw employeeResult.error

      setProfile(employeeResult.data || null)

      if (employeeResult.data?.role_id) {
        const roleResult = await supabase
          .from('roles')
          .select('id, name, access')
          .eq('id', employeeResult.data.role_id)
          .maybeSingle()

        if (roleResult.error) throw roleResult.error
        setRole(roleResult.data || null)
      } else {
        setRole(null)
      }
    } catch (err) {
      setError(err.message || 'Failed to load profile.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProfile()
  }, [])

  const profileName =
    profile?.name ||
    current?.employee_name ||
    current?.full_name ||
    current?.displayName ||
    current?.name ||
    current?.username ||
    (current?.email ? current.email.split('@')[0] : 'Admin')

  const profileUsername =
    current?.username ||
    (current?.email ? current.email.split('@')[0] : 'admin')

  const profileRole =
    role?.name ||
    current?.role_name ||
    (String(profileUsername).toLowerCase().includes('admin') ? 'Admin' : 'User')

  const profileAccess =
    role?.access ||
    current?.access_level ||
    (String(profileRole).toLowerCase() === 'admin' ? 'Full Access' : 'Standard Access')

  const profileActive = profile?.is_active === false ? 'Inactive' : 'Active'

  const summary = useMemo(() => ({
    businessName: settings.businessName || 'Business',
    role: profileRole,
    access: profileAccess,
    memberSince: fmtDate(profile?.created_at),
  }), [settings, profileRole, profileAccess, profile?.created_at])

  function saveSettings() {
    const next = {
      ...settings,
      currency: 'Philippine Peso (₱)',
    }
    setSettings(next)
    saveBusinessSettings(next)
    setOk('Settings saved.')
    setTimeout(() => setOk(''), 2500)
  }

  async function updatePassword() {
    setSaving(true)
    setError('')
    setOk('')

    try {
      if (!newPassword || newPassword.length < 8) throw new Error('Password must be at least 8 characters.')
      if (newPassword !== confirmPassword) throw new Error('Passwords do not match.')

      if (current?.employee_id) {
        const { error: updateError } = await supabase.rpc('update_employee_password', {
          p_employee_id: current.employee_id,
          p_new_password: newPassword,
        })
        if (updateError) throw updateError
      } else if (current?.username) {
        const { error: updateError } = await supabase
          .from('employee_accounts')
          .update({ password: newPassword, must_change_password: false })
          .eq('username', current.username)

        if (updateError) throw updateError
      } else {
        throw new Error('No logged in account found.')
      }

      setNewPassword('')
      setConfirmPassword('')
      setOk('Password updated. Use the new password next login.')
    } catch (err) {
      setError(err.message || 'Failed to update password.')
    } finally {
      setSaving(false)
    }
  }

  async function handleLogout() {
    await signOutEverywhere()
    setCurrent(null)
    setProfile(null)
    setRole(null)
    window.location.hash = '#/login'
    setTimeout(() => {
      window.location.reload()
    }, 40)
  }

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <div>
          <h1 style={styles.title}>Settings</h1>
          <p style={styles.sub}>Profile, security, business name, and logout.</p>
        </div>
        <button style={styles.ghostBtn} onClick={loadProfile}>
          Refresh
        </button>
      </div>

      {error && <div style={styles.error}>{error}</div>}
      {ok && <div style={styles.ok}>{ok}</div>}

      <div style={styles.summaryGrid}>
        <SummaryCard label="Business" value={summary.businessName} accent={RED} />
        <SummaryCard label="Role" value={summary.role} accent={BLUE} />
        <SummaryCard label="Access" value={summary.access} accent={GREEN} />
        <SummaryCard label="Member Since" value={summary.memberSince} accent={RED} valueColor={RED_DARK} />
      </div>

      <div style={styles.grid}>
        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <div>
              <h2 style={styles.h2}>Profile</h2>
              <p style={styles.sub}>Current logged in user information.</p>
            </div>
          </div>

          {loading ? (
            <div style={styles.empty}>Loading profile...</div>
          ) : (
            <div style={styles.profileWrap}>
              <div style={styles.avatar}>{initials(profileName)}</div>

              <div style={{ flex: 1 }}>
                <div style={styles.profileName}>{profileName}</div>
                <div style={styles.profileUsername}>@{profileUsername}</div>

                <div style={styles.badgeRow}>
                  <Badge tone="blue">{profileRole}</Badge>
                  <Badge tone="green">{profileAccess}</Badge>
                  <Badge tone={profileActive === 'Active' ? 'green' : 'red'}>{profileActive}</Badge>
                </div>

                <div style={styles.profileGrid}>
                  <div style={styles.infoBox}>
                    <div style={styles.infoLabel}>Email</div>
                    <div style={styles.infoValue}>{profile?.email || current?.email || '—'}</div>
                  </div>
                  <div style={styles.infoBox}>
                    <div style={styles.infoLabel}>Phone</div>
                    <div style={styles.infoValue}>{profile?.phone || current?.phone || '—'}</div>
                  </div>
                  <div style={styles.infoBox}>
                    <div style={styles.infoLabel}>Created</div>
                    <div style={styles.infoValue}>{fmtDate(profile?.created_at)}</div>
                  </div>
                  <div style={styles.infoBox}>
                    <div style={styles.infoLabel}>Employee ID</div>
                    <div style={styles.infoValue}>{profile?.id || current?.employee_id || '—'}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <div>
              <h2 style={styles.h2}>Business Info</h2>
              <p style={styles.sub}>Update the store name only.</p>
            </div>
          </div>

          <div style={styles.formGrid}>
            <label style={styles.label}>
              Business Name
              <input
                style={styles.input}
                value={settings.businessName}
                onChange={(e) => setSettings({ ...settings, businessName: e.target.value })}
              />
            </label>
          </div>

          <div style={styles.actionRow}>
            <button style={styles.primaryBtn} onClick={saveSettings}>
              Save Settings
            </button>
          </div>
        </div>

        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <div>
              <h2 style={styles.h2}>Security</h2>
              <p style={styles.sub}>Update your account password securely.</p>
            </div>
          </div>

          <div style={styles.notice}>
            Use at least 8 characters. Confirm the new password before saving.
          </div>

          <div style={styles.formGrid}>
            <label style={styles.label}>
              New Password
              <input
                style={styles.input}
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </label>

            <label style={styles.label}>
              Confirm Password
              <input
                style={styles.input}
                type={showPassword ? 'text' : 'password'}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>
          </div>

          <div style={styles.actionRow}>
            <button style={styles.secondaryBtn} onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? 'Hide Password' : 'Show Password'}
            </button>
            <button style={styles.primaryBtn} disabled={saving} onClick={updatePassword}>
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </div>

        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <div>
              <h2 style={styles.h2}>Session</h2>
              <p style={styles.sub}>End the current session and return to login.</p>
            </div>
          </div>

          <div style={styles.logoutBox}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, color: TEXT }}>Ready to sign out?</div>
              <div style={{ marginTop: 6, color: MUTED, fontSize: 14 }}>
                Logging out will clear saved session data and return you to the login screen.
              </div>
            </div>

            <button style={styles.logoutBtn} onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

const styles = {
  page: {
    padding: '22px',
    width: '100%',
    maxWidth: 'none',
    margin: 0,
    background: PAGE,
    minHeight: '100vh',
  },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  title: {
    margin: 0,
    fontSize: 34,
    fontWeight: 900,
    color: TEXT,
  },
  sub: {
    margin: '6px 0 0',
    color: MUTED,
    fontSize: 14,
  },
  h2: {
    margin: 0,
    fontSize: 24,
    fontWeight: 900,
    color: TEXT,
  },
  ghostBtn: {
    border: `1px solid ${BORDER}`,
    background: '#fff',
    color: TEXT,
    borderRadius: 14,
    padding: '12px 16px',
    fontWeight: 800,
    cursor: 'pointer',
  },
  primaryBtn: {
    border: 'none',
    background: RED,
    color: '#fff',
    borderRadius: 14,
    padding: '12px 18px',
    fontWeight: 900,
    fontSize: 14,
    cursor: 'pointer',
    boxShadow: '0 10px 20px rgba(239,0,15,.18)',
  },
  secondaryBtn: {
    border: `1px solid ${BORDER}`,
    background: '#fff',
    color: TEXT,
    borderRadius: 14,
    padding: '12px 18px',
    fontWeight: 800,
    fontSize: 14,
    cursor: 'pointer',
  },
  logoutBtn: {
    border: 'none',
    background: RED,
    color: '#fff',
    borderRadius: 14,
    padding: '12px 18px',
    fontWeight: 900,
    fontSize: 14,
    cursor: 'pointer',
    boxShadow: '0 10px 20px rgba(239,0,15,.18)',
    minWidth: 140,
  },
  error: {
    marginBottom: 16,
    background: RED_SOFT,
    color: '#991b1b',
    border: '1px solid #fecdd3',
    borderRadius: 14,
    padding: '12px 14px',
    fontWeight: 700,
  },
  ok: {
    marginBottom: 16,
    background: GREEN_SOFT,
    color: '#166534',
    border: '1px solid #bbf7d0',
    borderRadius: 14,
    padding: '12px 14px',
    fontWeight: 700,
  },
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(220px, 1fr))',
    gap: 18,
    marginBottom: 22,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: '1.2fr 1fr',
    gap: 22,
  },
  card: {
    background: PANEL,
    borderRadius: 22,
    border: `1px solid ${BORDER}`,
    padding: 22,
    boxShadow: '0 8px 24px rgba(0,0,0,.04)',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 16,
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  empty: {
    padding: 20,
    color: MUTED,
    fontWeight: 700,
  },
  profileWrap: {
    display: 'flex',
    gap: 18,
    alignItems: 'flex-start',
  },
  avatar: {
    width: 78,
    height: 78,
    minWidth: 78,
    borderRadius: 999,
    background: RED,
    color: '#fff',
    display: 'grid',
    placeItems: 'center',
    fontWeight: 900,
    fontSize: 28,
    boxShadow: '0 10px 20px rgba(239,0,15,.18)',
  },
  profileName: {
    fontSize: 26,
    fontWeight: 900,
    color: TEXT,
    lineHeight: 1.15,
  },
  profileUsername: {
    marginTop: 4,
    color: MUTED,
    fontSize: 14,
    fontWeight: 700,
  },
  badgeRow: {
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
    marginTop: 12,
    marginBottom: 16,
  },
  profileGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 12,
  },
  infoBox: {
    background: '#fafafa',
    border: `1px solid ${BORDER}`,
    borderRadius: 16,
    padding: '14px 16px',
  },
  infoLabel: {
    color: MUTED,
    fontSize: 12,
    fontWeight: 700,
    marginBottom: 6,
  },
  infoValue: {
    color: TEXT,
    fontWeight: 800,
    fontSize: 14,
    wordBreak: 'break-word',
  },
  formGrid: {
    display: 'grid',
    gap: 14,
  },
  label: {
    display: 'grid',
    gap: 8,
    fontWeight: 800,
    color: '#374151',
    fontSize: 14,
  },
  input: {
    width: '100%',
    border: '1px solid #cfd5dd',
    borderRadius: 12,
    background: '#fff',
    padding: '12px 14px',
    fontSize: 14,
    color: TEXT,
    outline: 'none',
  },
  notice: {
    background: '#fff7ed',
    border: '1px solid #fed7aa',
    color: '#9a3412',
    borderRadius: 14,
    padding: '12px 14px',
    fontWeight: 700,
    fontSize: 13,
    marginBottom: 16,
  },
  actionRow: {
    display: 'flex',
    gap: 10,
    flexWrap: 'wrap',
    marginTop: 18,
  },
  logoutBox: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 16,
    alignItems: 'center',
    background: '#fafafa',
    border: `1px solid ${BORDER}`,
    borderRadius: 18,
    padding: 18,
  },
}
