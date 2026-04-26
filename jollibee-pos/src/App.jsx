import { useState, useEffect, createContext, useContext } from 'react'
import { supabase } from './lib/supabase.js'
import LoginPage from './pages/Login.jsx'
import PageHome from './pages/Home.jsx'
import PagePOS from './pages/POS.jsx'
import PageEmployee from './pages/Employee.jsx'
import PageInventory from './pages/Inventory.jsx'
import { PageCustomer } from './pages/Customer.jsx'
import PageSettings from './pages/Settings.jsx'
import Nav from './components/Nav.jsx'

export const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

const G = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800&family=DM+Mono:wght@400;500&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { font-size: 16px; }
    body { font-family: 'DM Sans', sans-serif; background: #f5f4f0; color: #1a1a1a; -webkit-font-smoothing: antialiased; }
    :root {
      --bg: #f5f4f0;
      --surface: #ffffff;
      --border: #e0ddd6;
      --accent: #1a1a1a;
      --muted: #8a8780;
      --green: #2d6a4f;
      --red: #c1121f;
      --blue: #1d3557;
      --tag: #eae8e3;
      --radius: 10px;
      --shadow: 0 1px 4px rgba(0,0,0,.08);
    }
    input, select, textarea, button { font-family: inherit; }
    button { cursor: pointer; }
    ::-webkit-scrollbar { width: 5px; height: 5px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: #ccc; border-radius: 4px; }
    .nav-link { cursor: pointer; font-size: 14px; font-weight: 500; color: var(--muted); padding: 6px 10px; border-radius: 6px; transition: all .15s; white-space: nowrap; user-select: none; }
    .nav-link:hover, .nav-link.active { color: var(--accent); background: var(--tag); }
    @media(max-width: 768px) {
      .nav-desktop { display: none !important; }
      .nav-hamburger { display: flex !important; }
    }
    @media(min-width: 769px) {
      .nav-hamburger { display: none !important; }
    }
    @media(max-width: 768px) {
      .pos-grid { grid-template-columns: 1fr !important; }
      .pos-cart { position: fixed; bottom: 0; left: 0; right: 0; max-height: 45vh; overflow-y: auto; border-radius: 16px 16px 0 0; box-shadow: 0 -4px 20px rgba(0,0,0,.12); z-index: 50; }
      .stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
      .receipt-grid { grid-template-columns: 1fr !important; }
      .hide-mobile { display: none !important; }
    }
  `}</style>
)

export default function App() {
  const [session, setSession] = useState(undefined) // undefined = loading
  const [page, setPage] = useState('Home')
  const [cart, setCart] = useState([])
  const [receipts, setReceipts] = useState([])
  const [products, setProducts] = useState([])
  const [employees, setEmployees] = useState([])
  const [roles, setRoles] = useState([])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      if (!s) { setPage('Home'); setCart([]) }
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  // Load data once logged in
  useEffect(() => {
    if (!session) return
    loadProducts()
    loadEmployees()
    loadRoles()
    loadReceipts()
  }, [session])

  const loadProducts = async () => {
    const { data } = await supabase.from('products').select('*, categories(name)').eq('is_active', true).order('name')
    if (data) setProducts(data.map(p => ({ ...p, category: p.categories?.name || 'Other' })))
  }
  const loadEmployees = async () => {
    const { data } = await supabase.from('employees').select('*, roles(name, access)').order('name')
    if (data) setEmployees(data)
  }
  const loadRoles = async () => {
    const { data } = await supabase.from('roles').select('*').order('name')
    if (data) setRoles(data)
  }
  const loadReceipts = async () => {
    const { data } = await supabase.from('receipts').select('*, receipt_items(*, products(name))').order('created_at', { ascending: false }).limit(200)
    if (data) setReceipts(data)
  }

  if (session === undefined) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#ffffffff' }}>
        <G />
        <div style={{ textAlign: 'center', color: 'var(--muted)' }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>🐝</div>
          <div style={{ fontSize: 14 }}>BbZzzz…</div>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <>
        <G />
        <LoginPage onLogin={(s) => setSession(s)} />
      </>
    )
  }

  const renderPage = () => {
    switch (page) {
      case 'Home': return <PageHome receipts={receipts} />
      case 'Employee': return <PageEmployee employees={employees} setEmployees={setEmployees} roles={roles} setRoles={setRoles} reload={loadEmployees} reloadRoles={loadRoles} />
      case 'Customer': return <PageCustomer />
      case 'Inventory': return <PageInventory receipts={receipts} />
      case 'Settings': return <PageSettings session={session} />
      case 'POS': return <PagePOS products={products} cart={cart} setCart={setCart} setPage={setPage} setReceipts={setReceipts} session={session} />
      default: return <PageHome receipts={receipts} />
    }
  }

  return (
    <AuthContext.Provider value={{ session }}>
      <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
        <G />
        <Nav page={page} setPage={setPage} cart={cart} session={session} />
        <div style={{ paddingBottom: page === 'POS' ? 200 : 0 }}>
          {renderPage()}
        </div>
      </div>
    </AuthContext.Provider>
  )
}