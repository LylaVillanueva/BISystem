import { useEffect, useMemo, useState } from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { supabase } from '../lib/supabase.js'

const RED = '#ef4444'
const RED_DEEP = '#dc2626'
const ORANGE = '#f97316'
const AMBER = '#f59e0b'
const SLATE = '#334155'
const PANEL = '#ffffff'
const PAGE = '#f5f6f8'
const BORDER = '#e5e7eb'
const TEXT = '#111827'
const MUTED = '#6b7280'

const PIE_COLORS = ['#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6', '#10b981', '#f97316', '#0ea5e9']

function money(value) {
  return `₱${Number(value || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function numberify(obj) {
  if (!obj || typeof obj !== 'object') return obj
  const out = {}
  for (const [key, value] of Object.entries(obj)) {
    out[key] = typeof value === 'string' && value !== '' && !Number.isNaN(Number(value))
      ? Number(value)
      : value
  }
  return out
}

function manilaToday() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const y = parts.find(p => p.type === 'year')?.value
  const m = parts.find(p => p.type === 'month')?.value
  const d = parts.find(p => p.type === 'day')?.value
  return `${y}-${m}-${d}`
}

function manilaMonth() {
  return manilaToday().slice(0, 7)
}

function manilaYear() {
  return manilaToday().slice(0, 4)
}

function filterLabel(mode, day, month, year) {
  if (mode === 'day') return day
  if (mode === 'month') return month
  if (mode === 'year') return year
  return 'All dates'
}

function inferCategory(productName = '') {
  const name = productName.toLowerCase()
  if (name.includes('chicken') || name.includes('bucket') || name.includes('joy')) return 'Chicken'
  if (name.includes('burger') || name.includes('yum') || name.includes('cheesy')) return 'Burgers'
  if (name.includes('tea') || name.includes('coffee') || name.includes('juice') || name.includes('coke') || name.includes('sprite')) return 'Drinks'
  if (name.includes('halo') || name.includes('pie') || name.includes('sundae') || name.includes('dessert')) return 'Dessert'
  if (name.includes('fries') || name.includes('spaghetti') || name.includes('palabok') || name.includes('pasta')) return 'Sides'
  return 'Other'
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: '#fff',
      border: `1px solid ${BORDER}`,
      borderRadius: 12,
      padding: 10,
      boxShadow: '0 10px 24px rgba(0,0,0,.08)',
      fontSize: 12,
    }}>
      <div style={{ fontWeight: 800, marginBottom: 6 }}>{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} style={{ marginTop: 4, color: '#374151' }}>
          {entry.name}: {entry.dataKey.toLowerCase().includes('sales') || entry.dataKey === 'amount'
            ? money(entry.value)
            : Number(entry.value || 0).toLocaleString()}
        </div>
      ))}
    </div>
  )
}

function MetricCard({ title, value, subtitle, colors }) {
  return (
    <div
      style={{
        background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`,
        borderRadius: 22,
        padding: 22,
        color: '#fff',
        minHeight: 122,
        boxShadow: '0 12px 24px rgba(0,0,0,.08)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ fontSize: 30, lineHeight: 1 }}>{subtitle?.icon || '•'}</div>
        <div style={{ fontSize: 13, opacity: .92, fontWeight: 700 }}>{subtitle?.tag || ''}</div>
      </div>
      <div style={{ marginTop: 18, fontSize: 18, fontWeight: 900, lineHeight: 1.3 }}>{value}</div>
      <div style={{ marginTop: 6, fontSize: 14, opacity: .95 }}>{title}</div>
    </div>
  )
}

function SectionCard({ title, children, style }) {
  return (
    <div
      style={{
        background: PANEL,
        border: `1px solid ${BORDER}`,
        borderRadius: 22,
        padding: 20,
        boxShadow: '0 6px 20px rgba(0,0,0,.04)',
        ...style,
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 20 }}>{title}</h3>
      {children}
    </div>
  )
}

function FilterBar({ mode, setMode, day, setDay, month, setMonth, year, setYear, onRefresh, loading }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <select value={mode} onChange={(e) => setMode(e.target.value)} style={styles.input}>
          <option value="day">By day</option>
          <option value="month">By month</option>
          <option value="year">By year</option>
          <option value="all">All dates</option>
        </select>

        {mode === 'day' && (
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} style={styles.input} />
        )}
        {mode === 'month' && (
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} style={styles.input} />
        )}
        {mode === 'year' && (
          <input type="number" min="2020" max="2100" value={year} onChange={(e) => setYear(e.target.value)} style={{ ...styles.input, width: 120 }} />
        )}
      </div>

      <button onClick={onRefresh} disabled={loading} style={styles.liveBtn}>
        {loading ? 'Loading...' : 'Live Data'}
      </button>
    </div>
  )
}

export default function Home() {
  const [mode, setMode] = useState('day')
  const [day, setDay] = useState(manilaToday())
  const [month, setMonth] = useState(manilaMonth())
  const [year, setYear] = useState(manilaYear())

  const [summary, setSummary] = useState({
    gross_sales: 0,
    receipt_count: 0,
    average_ticket: 0,
  })
  const [topItems, setTopItems] = useState([])
  const [chartRows, setChartRows] = useState([])
  const [recentTransactions, setRecentTransactions] = useState([])
  const [availableProducts, setAvailableProducts] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const rpcParams = useMemo(() => ({
    p_mode: mode,
    p_day: day || null,
    p_month: month || null,
    p_year: year ? Number(year) : null,
  }), [mode, day, month, year])

  async function load() {
    setLoading(true)
    setError('')

    try {
      const [summaryResult, topItemsResult, chartResult, availableProductsResult] = await Promise.all([
        supabase.rpc('get_dashboard_summary_fast', rpcParams),
        supabase.rpc('get_dashboard_top_items_fast', { ...rpcParams, p_limit: 10 }),
        supabase.rpc('get_dashboard_chart_fast', rpcParams),
        supabase
          .from('products')
          .select('id', { count: 'exact', head: true })
          .eq('is_active', true),
      ])

      if (summaryResult.error) throw summaryResult.error
      if (topItemsResult.error) throw topItemsResult.error
      if (chartResult.error) throw chartResult.error
      if (availableProductsResult.error) throw availableProductsResult.error

      const summaryRow = numberify(summaryResult.data?.[0] || {})
      const topRows = (topItemsResult.data || []).map(numberify)
      const chartData = (chartResult.data || []).map(numberify)

      setSummary({
        gross_sales: summaryRow.gross_sales || 0,
        receipt_count: summaryRow.receipt_count || 0,
        average_ticket: summaryRow.average_ticket || 0,
      })
      setTopItems(topRows)
      setChartRows(chartData)
      setAvailableProducts(availableProductsResult.count || 0)

      let receiptQuery = supabase
        .from('receipts')
        .select('receipt_number,total,created_at,payment_method')
        .order('created_at', { ascending: false })
        .limit(10)

      if (mode === 'day' && day) {
        receiptQuery = receiptQuery.gte('created_at', `${day}T00:00:00+08:00`).lte('created_at', `${day}T23:59:59.999+08:00`)
      } else if (mode === 'month' && month) {
        const [y, m] = month.split('-')
        const last = new Date(Number(y), Number(m), 0).getDate()
        receiptQuery = receiptQuery
          .gte('created_at', `${month}-01T00:00:00+08:00`)
          .lte('created_at', `${month}-${String(last).padStart(2, '0')}T23:59:59.999+08:00`)
      } else if (mode === 'year' && year) {
        receiptQuery = receiptQuery
          .gte('created_at', `${year}-01-01T00:00:00+08:00`)
          .lte('created_at', `${year}-12-31T23:59:59.999+08:00`)
      }

      const recentResult = await receiptQuery
      if (recentResult.error) throw recentResult.error
      setRecentTransactions((recentResult.data || []).map(numberify))
    } catch (err) {
      setError(err.message || 'Failed to load dashboard.')
      setSummary({ gross_sales: 0, receipt_count: 0, average_ticket: 0 })
      setTopItems([])
      setChartRows([])
      setRecentTransactions([])
      setAvailableProducts(0)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [rpcParams])

  const itemSold = useMemo(
    () => topItems.reduce((sum, row) => sum + Number(row.qty_sold || 0), 0),
    [topItems]
  )

  const topProduct = topItems[0]?.product_name || '—'

  const pieData = useMemo(() => {
    const grouped = {}
    topItems.forEach((row) => {
      const category = inferCategory(row.product_name)
      grouped[category] = (grouped[category] || 0) + Number(row.sales || 0)
    })
    return Object.entries(grouped).map(([name, value]) => ({ name, value }))
  }, [topItems])

  const label = filterLabel(mode, day, month, year)

  return (
    <div style={styles.page}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, alignItems: 'flex-start', marginBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 34, fontWeight: 900 }}>Dashboard</h1>
        </div>
      </div>

      <FilterBar
        mode={mode}
        setMode={setMode}
        day={day}
        setDay={setDay}
        month={month}
        setMonth={setMonth}
        year={year}
        setYear={setYear}
        onRefresh={load}
        loading={loading}
      />

      {error && (
        <div style={styles.error}>{error}</div>
      )}

      <div style={styles.metricsGrid}>
        <MetricCard
          title="Total Sales"
          value={money(summary.gross_sales)}
          subtitle={{ tag: 'Today', icon: '↗' }}
          colors={['#ff2241', '#ef000f']}
        />
        <MetricCard
          title="Items Sold"
          value={Number(itemSold || 0).toLocaleString()}
          subtitle={{ tag: 'Today', icon: '🛒' }}
          colors={['#ff7a00', '#ff5c00']}
        />
        <MetricCard
          title="Top Product"
          value={topProduct}
          subtitle={{ tag: 'Popular', icon: '📦' }}
          colors={['#f7a100', '#ee8b00']}
        />
        <MetricCard
          title="Available Products"
          value={Number(availableProducts || 0).toLocaleString()}
          subtitle={{ tag: 'Inventory', icon: '✔' }}
          colors={['#36455f', '#273247']}
        />
      </div>

      <div style={styles.chartsGrid}>
        <SectionCard title="Sales Trend">
          <div style={{ width: '100%', height: 320 }}>
            <ResponsiveContainer>
              <LineChart data={chartRows} margin={{ top: 8, right: 18, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="period_label" tick={{ fill: '#52525b', fontSize: 12 }} />
                <YAxis tick={{ fill: '#52525b', fontSize: 12 }} />
                <Tooltip content={<ChartTooltip />} />
                <Line
                  type="monotone"
                  dataKey="gross_sales"
                  name="Sales"
                  stroke="#ef4444"
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="By Category">
          <div style={{ width: '100%', height: 320 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={0}
                  outerRadius={92}
                  paddingAngle={1}
                  label={({ name }) => name}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      <div style={styles.bottomGrid}>
        <SectionCard title="Top 10 Products">
          <div style={{ display: 'grid', gap: 12 }}>
            {loading ? (
              <div style={styles.empty}>Loading...</div>
            ) : topItems.length ? (
              topItems.slice(0, 10).map((row, index) => (
                <div
                  key={row.product_name}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '52px 1fr auto',
                    alignItems: 'center',
                    gap: 14,
                    padding: '14px 12px',
                    borderRadius: 16,
                    background: '#fafafa',
                    border: `1px solid ${BORDER}`,
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 999,
                      background: RED_DEEP,
                      color: '#fff',
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 900,
                      fontSize: 18,
                    }}
                  >
                    {index + 1}
                  </div>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 16 }}>{row.product_name}</div>
                    <div style={{ color: MUTED, marginTop: 2 }}>{Number(row.qty_sold || 0).toLocaleString()} sold</div>
                  </div>
                  <div style={{ color: RED_DEEP, fontWeight: 900, fontSize: 16 }}>{money(row.sales)}</div>
                </div>
              ))
            ) : (
              <div style={styles.empty}>No sales data.</div>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Recent Transactions">
          <div style={{ display: 'grid', gap: 6 }}>
            {loading ? (
              <div style={styles.empty}>Loading...</div>
            ) : recentTransactions.length ? (
              recentTransactions.map((row) => (
                <div
                  key={`${row.receipt_number}-${row.created_at}`}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr auto',
                    gap: 12,
                    alignItems: 'center',
                    padding: '14px 2px',
                    borderBottom: `1px solid ${BORDER}`,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: '#475569' }}>
                      TXN-{row.receipt_number || '—'}
                    </div>
                    <div style={{ marginTop: 4, fontSize: 13, color: MUTED }}>
                      {new Date(row.created_at).toLocaleString('en-PH', {
                        month: 'short',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                  <div style={{ color: RED_DEEP, fontWeight: 900, fontSize: 16 }}>
                    {money(row.total)}
                  </div>
                </div>
              ))
            ) : (
              <div style={styles.empty}>No recent transactions.</div>
            )}
          </div>
        </SectionCard>
      </div>
    </div>
  )
}

const styles = {
  page: {
    padding: '22px',
    background: PAGE,
    minHeight: '100%',
    color: TEXT,
  },
  input: {
    border: `1px solid ${BORDER}`,
    background: '#fff',
    borderRadius: 12,
    padding: '12px 14px',
    fontSize: 14,
    outline: 'none',
    minWidth: 120,
  },
  liveBtn: {
    border: 'none',
    background: '#ef000f',
    color: '#fff',
    borderRadius: 14,
    padding: '12px 18px',
    fontWeight: 900,
    fontSize: 14,
    cursor: 'pointer',
    boxShadow: '0 10px 20px rgba(239,0,15,.18)',
  },
  error: {
    marginBottom: 16,
    background: '#fff1f2',
    color: '#991b1b',
    border: '1px solid #fecdd3',
    borderRadius: 14,
    padding: '12px 14px',
    fontWeight: 700,
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(220px, 1fr))',
    gap: 18,
    marginBottom: 24,
  },
  chartsGrid: {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: 22,
    marginBottom: 26,
  },
  bottomGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 22,
  },
  empty: {
    padding: '20px 0',
    color: MUTED,
    fontWeight: 700,
  },
}
