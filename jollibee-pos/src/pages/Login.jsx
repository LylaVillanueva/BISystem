import { useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'

const STORAGE_KEYS = [
  'currentEmployee',
  'employeeSession',
  'employee_session',
  'pos_user',
  'pos_session',
  'sessionUser',
]

const PAGES_BY_ROLE = {
  admin: ['Home', 'Customer', 'Inventory', 'Employee', 'POS', 'Settings'],
  manager: ['Home', 'Customer', 'Inventory', 'Employee', 'POS', 'Settings'],
  supervisor: ['Home', 'Customer', 'Inventory', 'POS', 'Settings'],
  cashier: ['POS', 'Customer', 'Settings'],
  default: ['POS', 'Settings'],
}

const ROLE_ACCESS_LABELS = {
  admin: 'Full Access',
  manager: 'Manager Access',
  supervisor: 'Supervisor Access',
  cashier: 'POS Access',
}

const THEME = {
  red: '#ef000f',
  redSoft: '#fff1f2',
  panel: '#ffffff',
  page: '#f5f6f8',
  border: '#e5e7eb',
  text: '#111827',
  muted: '#6b7280',
  blue: '#1d4ed8',
}

function getRoleKey(roleName = '', accessLevel = '') {
  const source = `${roleName} ${accessLevel}`.toLowerCase()

  if (source.includes('admin') || source.includes('full access')) return 'admin'
  if (source.includes('manager')) return 'manager'
  if (source.includes('supervisor')) return 'supervisor'
  if (source.includes('cashier') || source.includes('pos access')) return 'cashier'

  return 'default'
}

function normalizeAccess(roleName = '', accessLevel = '') {
  const roleKey = getRoleKey(roleName, accessLevel)
  return ROLE_ACCESS_LABELS[roleKey] || accessLevel || 'Standard Access'
}

function allowedPagesFor(roleName = '', accessLevel = '') {
  const roleKey = getRoleKey(roleName, accessLevel)
  return PAGES_BY_ROLE[roleKey] || PAGES_BY_ROLE.default
}

function defaultPageFor(roleName = '', accessLevel = '', mustChangePassword = false) {
  if (mustChangePassword) return 'Settings'

  const allowedPages = allowedPagesFor(roleName, accessLevel)
  return allowedPages.includes('Home') ? 'Home' : allowedPages[0] || 'POS'
}

function firstNonEmpty(...values) {
  for (const value of values) {
    if (value !== null && value !== undefined && String(value).trim() !== '') {
      return value
    }
  }

  return ''
}

function saveSession(session) {
  const serializedSession = JSON.stringify(session)

  STORAGE_KEYS.forEach((key) => {
    try {
      localStorage.setItem(key, serializedSession)
      sessionStorage.setItem(key, serializedSession)
    } catch {
      // Storage can fail in private browsing. Login should still continue.
    }
  })
}

function buildEmployeeSession(employee) {
  const roleName = firstNonEmpty(employee.role_name, 'Cashier')
  const accessLevel = normalizeAccess(
    roleName,
    firstNonEmpty(employee.access_level, employee.role_access, 'POS Access'),
  )
  const mustChangePassword = employee.must_change_password === true
  const employeeName = firstNonEmpty(employee.employee_name, employee.name, employee.username, 'User')
  const email = firstNonEmpty(employee.email, '')

  return {
    auth_type: 'custom_employee_login',
    account_id: firstNonEmpty(employee.account_id, employee.id, null),
    employee_id: firstNonEmpty(employee.employee_id, null),
    employee_name: employeeName,
    username: firstNonEmpty(employee.username, email.split('@')[0], 'user'),
    email,
    phone: firstNonEmpty(employee.phone, ''),
    role_id: firstNonEmpty(employee.role_id, null),
    role_name: roleName,
    access_level: accessLevel,
    allowed_pages: allowedPagesFor(roleName, accessLevel),
    default_page: defaultPageFor(roleName, accessLevel, mustChangePassword),
    must_change_password: mustChangePassword,
    created_at: firstNonEmpty(employee.created_at, null),
    user: {
      id: firstNonEmpty(employee.employee_id, employee.account_id, employee.id, 'custom-user'),
      email,
      name: employeeName,
      username: firstNonEmpty(employee.username, 'user'),
    },
  }
}

export default function LoginPage({ onLogin }) {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const canSubmit = useMemo(
    () => Boolean(identifier.trim() && password),
    [identifier, password],
  )

  async function handleLogin(event) {
    event.preventDefault()

    if (!canSubmit) {
      setError('Please fill in your username/email and password.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const { data, error: loginError } = await supabase.rpc('employee_login', {
        p_identifier: identifier.trim(),
        p_password: password,
      })

      if (loginError) throw loginError

      const employee = Array.isArray(data) ? data[0] : data
      if (!employee) throw new Error('Invalid username/email or password.')
      if (employee.is_active === false) throw new Error('This employee account is inactive.')

      const session = buildEmployeeSession(employee)
      saveSession(session)
      onLogin?.(session)
    } catch (err) {
      setError(err?.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main style={styles.page}>
      <section style={styles.wrap}>
        <aside style={styles.brandCol}>
          <div style={styles.logo}>🐝</div>
          <h1 style={styles.brandTitle}>Jollibee EDSA Kamias</h1>
          <p style={styles.brandSub}>Point-of-Sale System</p>

          <div style={styles.sideCard}>
            <h2 style={styles.sideTitle}>Role-based login</h2>
            <div style={styles.sideList}>
              <p><b>Admin</b> can access all main modules.</p>
              <p><b>Manager</b> can manage daily operations.</p>
              <p><b>Cashier</b> goes directly to POS and customer records.</p>
            </div>
          </div>
        </aside>

        <section style={styles.card}>
          <div style={styles.cardAccent} />

          <header style={styles.headerBlock}>
            <h2 style={styles.cardTitle}>Sign in</h2>
            <p style={styles.cardSub}>Use your employee username or email.</p>
          </header>

          {error && <div style={styles.error}>{error}</div>}

          <form onSubmit={handleLogin} style={styles.form}>
            <label style={styles.label}>
              Username or Email
              <input
                autoComplete="username"
                onChange={(event) => setIdentifier(event.target.value)}
                placeholder="lyla.villanueva or admin@email.com"
                style={styles.input}
                type="text"
                value={identifier}
              />
            </label>

            <label style={styles.label}>
              Password
              <input
                autoComplete="current-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter password"
                style={styles.input}
                type={showPassword ? 'text' : 'password'}
                value={password}
              />
            </label>

            <button
              onClick={() => setShowPassword((visible) => !visible)}
              style={styles.linkBtn}
              type="button"
            >
              {showPassword ? 'Hide password' : 'Show password'}
            </button>

            <button
              disabled={loading || !canSubmit}
              style={{
                ...styles.primaryBtn,
                opacity: loading || !canSubmit ? 0.65 : 1,
                cursor: loading || !canSubmit ? 'not-allowed' : 'pointer',
              }}
              type="submit"
            >
              {loading ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <p style={styles.footNote}>Access is loaded from your employee account role.</p>
        </section>
      </section>
    </main>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    background: THEME.page,
    display: 'grid',
    placeItems: 'center',
    padding: 20,
  },
  wrap: {
    width: '100%',
    maxWidth: 1080,
    display: 'grid',
    gridTemplateColumns: '1fr 480px',
    gap: 24,
    alignItems: 'stretch',
  },
  brandCol: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    padding: '24px 10px',
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 999,
    background: THEME.red,
    color: '#fff',
    display: 'grid',
    placeItems: 'center',
    fontSize: 40,
    boxShadow: '0 16px 28px rgba(239,0,15,.18)',
    marginBottom: 18,
  },
  brandTitle: {
    margin: 0,
    fontSize: 38,
    fontWeight: 900,
    color: THEME.text,
    lineHeight: 1.1,
  },
  brandSub: {
    margin: '8px 0 20px',
    color: THEME.muted,
    fontSize: 15,
    fontWeight: 600,
  },
  sideCard: {
    background: THEME.panel,
    border: `1px solid ${THEME.border}`,
    borderRadius: 22,
    padding: 18,
    boxShadow: '0 8px 24px rgba(0,0,0,.04)',
    maxWidth: 460,
  },
  sideTitle: {
    fontSize: 16,
    fontWeight: 900,
    color: THEME.text,
    margin: '0 0 10px',
  },
  sideList: {
    display: 'grid',
    gap: 10,
    color: '#374151',
    fontSize: 14,
    lineHeight: 1.5,
  },
  card: {
    background: THEME.panel,
    border: `1px solid ${THEME.border}`,
    borderRadius: 24,
    padding: 28,
    boxShadow: '0 12px 28px rgba(0,0,0,.06)',
    position: 'relative',
    overflow: 'hidden',
  },
  cardAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 6,
    background: THEME.red,
  },
  headerBlock: {
    marginBottom: 20,
  },
  cardTitle: {
    margin: 0,
    fontSize: 28,
    fontWeight: 900,
    color: THEME.text,
  },
  cardSub: {
    margin: '6px 0 0',
    color: THEME.muted,
    fontSize: 14,
  },
  form: {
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
    borderRadius: 14,
    background: '#fff',
    padding: '13px 15px',
    fontSize: 15,
    color: THEME.text,
    outline: 'none',
  },
  primaryBtn: {
    border: 'none',
    background: THEME.red,
    color: '#fff',
    borderRadius: 14,
    padding: '13px 18px',
    fontWeight: 900,
    fontSize: 15,
    boxShadow: '0 10px 20px rgba(239,0,15,.18)',
    marginTop: 4,
  },
  linkBtn: {
    border: 'none',
    background: 'transparent',
    color: THEME.blue,
    padding: 0,
    textAlign: 'left',
    cursor: 'pointer',
    fontWeight: 700,
    fontSize: 13,
  },
  footNote: {
    marginTop: 18,
    color: THEME.muted,
    fontSize: 13,
    fontWeight: 600,
  },
  error: {
    marginBottom: 14,
    background: THEME.redSoft,
    color: '#991b1b',
    border: '1px solid #fecdd3',
    borderRadius: 14,
    padding: '12px 14px',
    fontWeight: 700,
  },
}
