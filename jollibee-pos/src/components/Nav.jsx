import { useMemo, useState } from 'react'

const DEFAULT_NAV_ITEMS = ['Home', 'Customer', 'Inventory', 'Employee', 'POS', 'Settings']

function getAllowedPages(session) {
  if (Array.isArray(session?.allowed_pages) && session.allowed_pages.length) {
    return session.allowed_pages
  }

  return DEFAULT_NAV_ITEMS
}

function getInitials(session) {
  const source =
    session?.employee_name ||
    session?.user?.name ||
    session?.username ||
    session?.user?.email ||
    session?.email ||
    'JB'

  return String(source)
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function isActivePage(currentPage, navPage) {
  return currentPage === navPage
}

function NavLink({ active, children, onClick }) {
  return (
    <span className={`nav-link${active ? ' active' : ''}`} onClick={onClick}>
      {children}
    </span>
  )
}

function CartShortcut({ active, count, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        ...styles.cartButton,
        background: active ? 'var(--accent)' : '#fff',
      }}
      title="Point-of-Sale"
      type="button"
    >
      <span style={{ fontSize: 15, color: active ? '#fff' : 'var(--accent)' }}>🛒</span>
      {count > 0 && <span style={styles.cartBadge}>{count}</span>}
    </button>
  )
}

function ProfileButton({ initials, label, onClick }) {
  return (
    <button onClick={onClick} style={styles.profileButton} title="Open Settings" type="button">
      <span style={styles.avatar}>{initials}</span>
      {label && <span style={styles.profileLabel}>{label}</span>}
    </button>
  )
}

export default function Nav({ page, setPage, cart = [], session }) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const allowedPages = useMemo(() => getAllowedPages(session), [session])
  const visibleNavItems = allowedPages.filter((item) => !['POS', 'Settings'].includes(item))
  const canUsePOS = allowedPages.includes('POS')
  const canUseSettings = allowedPages.includes('Settings')
  const cartCount = cart.reduce((total, item) => total + Number(item.qty || 0), 0)
  const initials = getInitials(session)
  const profileLabel = session?.employee_name || session?.username || session?.email || session?.user?.email || ''

  function goTo(nextPage) {
    setPage(nextPage)
    setMobileOpen(false)
  }

  return (
    <>
      <nav style={styles.navbar}>
        <button onClick={() => goTo(allowedPages[0] || 'POS')} style={styles.brand} type="button">
          🐝 Jollibee
        </button>

        <div className="nav-desktop" style={styles.desktopLinks}>
          {visibleNavItems.map((item) => (
            <NavLink key={item} active={isActivePage(page, item)} onClick={() => goTo(item)}>
              {item}
            </NavLink>
          ))}

          {canUsePOS && (
            <CartShortcut active={page === 'POS'} count={cartCount} onClick={() => goTo('POS')} />
          )}

          {canUseSettings && (
            <ProfileButton initials={initials} onClick={() => goTo('Settings')} />
          )}
        </div>

        <button
          className="nav-hamburger"
          onClick={() => setMobileOpen((open) => !open)}
          style={styles.hamburger}
          type="button"
        >
          {mobileOpen ? '✕' : '☰'}
        </button>
      </nav>

      {mobileOpen && (
        <div style={styles.mobileMenu}>
          {visibleNavItems.map((item) => (
            <NavLink key={item} active={isActivePage(page, item)} onClick={() => goTo(item)}>
              {item}
            </NavLink>
          ))}

          {canUsePOS && (
            <NavLink active={page === 'POS'} onClick={() => goTo('POS')}>
              🛒 Point-of-Sale{cartCount > 0 ? ` (${cartCount})` : ''}
            </NavLink>
          )}

          {canUseSettings && (
            <button onClick={() => goTo('Settings')} style={styles.mobileProfile} type="button">
              <span style={styles.avatar}>{initials}</span>
              <span>
                <span style={styles.mobileProfileLabel}>{profileLabel || 'Profile'}</span>
                <span style={styles.mobileProfileTitle}>Open Settings</span>
              </span>
            </button>
          )}
        </div>
      )}
    </>
  )
}

const styles = {
  navbar: {
    background: '#fff',
    borderBottom: '1.5px solid var(--border)',
    padding: '0 20px',
    height: 60,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'sticky',
    top: 0,
    zIndex: 100,
  },
  brand: {
    border: '1.5px solid #ff2b2bff',
    borderRadius: 8,
    padding: '6px 16px',
    background: '#fff',
    color: '#ff2b2bff',
    fontWeight: 700,
    fontSize: 14,
    letterSpacing: 0.5,
    flexShrink: 0,
    cursor: 'pointer',
  },
  desktopLinks: {
    display: 'flex',
    alignItems: 'center',
    gap: 2,
  },
  cartButton: {
    marginLeft: 8,
    width: 34,
    height: 34,
    border: '1.5px solid var(--border)',
    borderRadius: 8,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    background: 'var(--red)',
    color: '#fff',
    fontSize: 10,
    fontWeight: 700,
    width: 16,
    height: 16,
    borderRadius: 8,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileButton: {
    marginLeft: 10,
    border: 0,
    background: 'transparent',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    cursor: 'pointer',
  },
  profileLabel: {
    maxWidth: 160,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    color: 'var(--muted)',
    fontSize: 12,
    fontWeight: 700,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: '50%',
    background: '#1a1a1a',
    color: '#fff',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 12,
    fontWeight: 700,
  },
  hamburger: {
    background: 'none',
    border: '1.5px solid var(--border)',
    borderRadius: 8,
    padding: '6px 10px',
    cursor: 'pointer',
    fontSize: 18,
    display: 'none',
  },
  mobileMenu: {
    background: '#fff',
    borderBottom: '1.5px solid var(--border)',
    padding: '8px 16px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    zIndex: 99,
    position: 'relative',
  },
  mobileProfile: {
    border: 0,
    borderTop: '1px solid var(--border)',
    background: '#fff',
    marginTop: 8,
    padding: '10px 0 0',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    cursor: 'pointer',
    textAlign: 'left',
  },
  mobileProfileLabel: {
    display: 'block',
    fontSize: 12,
    color: 'var(--muted)',
  },
  mobileProfileTitle: {
    display: 'block',
    fontSize: 13,
    fontWeight: 700,
  },
}
