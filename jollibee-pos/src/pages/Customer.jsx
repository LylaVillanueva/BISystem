import { useState, useEffect, useMemo } from "react";
import { supabase } from "../lib/supabase.js";
import { Badge, Modal, Card } from "../components/UI.jsx";

const RED = "#ef000f";
const GREEN = "#16a34a";
const GREEN_DARK = "#15803d";
const ORANGE = "#f59e0b";
const RED_SOFT = "#fff1f2";
const PANEL = "#ffffff";
const PAGE = "#f5f6f8";
const BORDER = "#e5e7eb";
const TEXT = "#111827";
const MUTED = "#6b7280";
const PAGE_SIZE = 50;

function peso(value, decimals = 2) {
  return `₱${Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function fmtDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-CA");
}

function fmtDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-PH", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getManilaDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  return `${year}-${month}-${day}`;
}

function getDateRange(filterType, day, month, year) {
  if (filterType === "day") {
    return {
      label: day,
      from: `${day}T00:00:00+08:00`,
      to: `${day}T23:59:59.999+08:00`,
    };
  }

  if (filterType === "month") {
    const [y, m] = month.split("-").map(Number);
    const lastDay = new Date(y, m, 0).getDate();
    const mm = String(m).padStart(2, "0");
    const last = String(lastDay).padStart(2, "0");
    return {
      label: month,
      from: `${y}-${mm}-01T00:00:00+08:00`,
      to: `${y}-${mm}-${last}T23:59:59.999+08:00`,
    };
  }

  if (filterType === "year") {
    return {
      label: year,
      from: `${year}-01-01T00:00:00+08:00`,
      to: `${year}-12-31T23:59:59.999+08:00`,
    };
  }

  return { label: "all_dates", from: null, to: null };
}

function receiptLabel(receipt) {
  if (receipt?.receipt_number)
    return `R-${String(receipt.receipt_number).padStart(4, "0")}`;
  return `${String(receipt?.id || "").slice(0, 8)}…`;
}

function exportRows(receipts) {
  return receipts.map((r) => ({
    "Receipt #": receiptLabel(r),
    Date: fmtDate(r.created_at || r.date),
    "Date & Time": fmtDateTime(r.created_at || r.date),
    Cashier: r.employee_name || "—",
    Type: r.type || "Sale",
    Payment: r.payment_method || r.payment || "—",
    Total: Number(r.total || 0),
    "Amount Paid": Number(r.amount_paid || r.total || 0),
    Change: Number(r.change_amount || r.change || 0),
  }));
}

function dlCSV(rows, filename) {
  if (!rows.length) return alert("No receipts to export.");

  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((header) => `"${String(row[header] ?? "").replace(/"/g, '""')}"`)
        .join(","),
    ),
  ].join("\n");

  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8;" }),
  );
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

function tableHTML(title, rows) {
  const headers = rows[0] ? Object.keys(rows[0]) : [];

  return `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #111827; padding: 24px; font-size: 12px; }
          h1 { font-size: 20px; margin: 0 0 4px; color: #ef000f; }
          p { color: #6b7280; margin: 0 0 16px; }
          table { width: 100%; border-collapse: collapse; }
          th { background: #f9fafb; color: #374151; padding: 10px; text-align: left; font-size: 11px; border-bottom: 2px solid #e5e7eb; text-transform: uppercase; letter-spacing: .04em; }
          td { padding: 10px; border-bottom: 1px solid #eee; }
        </style>
      </head>
      <body>
        <h1>Jollibee EDSA Kamias — ${title}</h1>
        <p>Generated: ${new Date().toLocaleString("en-PH")}</p>
        <table>
          <thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
          <tbody>${rows.map((row) => `<tr>${headers.map((h) => `<td>${row[h] ?? ""}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </body>
    </html>
  `;
}

function dlDOC(title, rows, filename) {
  if (!rows.length) return alert("No receipts to export.");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([tableHTML(title, rows)], {
      type: "application/msword;charset=utf-8;",
    }),
  );
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

function dlPDF(title, rows) {
  if (!rows.length) return alert("No receipts to export.");
  const win = window.open("", "_blank");
  if (!win)
    return alert("Please allow popups so the PDF print window can open.");
  win.document.write(tableHTML(title, rows));
  win.document.close();
  win.focus();
  win.print();
}

function SummaryCard({ label, value, accent = RED, valueColor = TEXT }) {
  return (
    <Card
      style={{
        background: PANEL,
        border: `1px solid ${BORDER}`,
        borderLeft: `4px solid ${accent}`,
        borderRadius: 18,
        padding: "22px 24px",
        boxShadow: "0 6px 16px rgba(0,0,0,.04)",
      }}
    >
      <div
        style={{ color: MUTED, fontSize: 14, marginBottom: 8, fontWeight: 600 }}
      >
        {label}
      </div>
      <div
        style={{
          color: valueColor,
          fontWeight: 900,
          fontSize: 22,
          lineHeight: 1.1,
        }}
      >
        {value}
      </div>
    </Card>
  );
}

function ExportButton({ children, onClick, danger = false }) {
  return (
    <button
      onClick={onClick}
      style={{
        border: "none",
        background: danger ? RED : GREEN,
        color: "#fff",
        borderRadius: 12,
        padding: "12px 16px",
        fontSize: 14,
        fontWeight: 800,
        cursor: "pointer",
        boxShadow: `0 10px 20px ${danger ? "rgba(239,0,15,.14)" : "rgba(22,163,74,.14)"}`,
      }}
    >
      {children}
    </button>
  );
}

function SearchField({ value, onChange }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        border: `1px solid #cfd5dd`,
        borderRadius: 14,
        background: "#fff",
        padding: "12px 14px",
      }}
    >
      <span style={{ color: "#9ca3af", fontSize: 20 }}>⌕</span>
      <input
        value={value}
        onChange={onChange}
        placeholder="Search by receipt, cashier, payment or date..."
        style={{
          border: "none",
          outline: "none",
          flex: 1,
          background: "transparent",
          fontSize: 15,
          color: TEXT,
        }}
      />
    </div>
  );
}

function FilterSelect({ label, value, onChange, children }) {
  return (
    <div>
      <div
        style={{
          fontSize: 13,
          color: "#374151",
          fontWeight: 700,
          marginBottom: 8,
        }}
      >
        {label}
      </div>
      <select value={value} onChange={onChange} style={styles.select}>
        {children}
      </select>
    </div>
  );
}

export function PageCustomer({ receipts: liveReceipts = [] }) {
  const today = getManilaDate();

  const [dbReceipts, setDbReceipts] = useState([]);
  const [employees, setEmployees] = useState(["All"]);
  const [loading, setLoading] = useState(true);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [error, setError] = useState("");

  const [filterType, setFilterType] = useState("all");
  const [day, setDay] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [year, setYear] = useState(today.slice(0, 4));
  const [typeFilter, setTypeFilter] = useState("All");
  const [payFilter, setPayFilter] = useState("All");
  const [empFilter, setEmpFilter] = useState("All");
  const [search, setSearch] = useState("");

  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [viewR, setViewR] = useState(null);
  const [viewItems, setViewItems] = useState([]);

  const range = useMemo(
    () => getDateRange(filterType, day, month, year),
    [filterType, day, month, year],
  );

  async function loadEmployees() {
    const { data, error: employeeError } = await supabase
      .from("employees")
      .select("name")
      .order("name", { ascending: true });
    if (!employeeError)
      setEmployees(["All", ...(data || []).map((e) => e.name).filter(Boolean)]);
  }

  async function loadReceipts() {
    setError("");
    setLoading(true);
    try {
      const from = (page - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      let query = supabase
        .from("receipts")
        .select(
          "id, receipt_number, employee_name, type, payment_method, total, amount_paid, change_amount, payment_reference, created_at",
          { count: "exact" },
        )
        .order("created_at", { ascending: false })
        .range(from, to);

      if (range.from && range.to)
        query = query.gte("created_at", range.from).lte("created_at", range.to);
      if (typeFilter !== "All") query = query.eq("type", typeFilter);
      if (payFilter !== "All") query = query.eq("payment_method", payFilter);
      if (empFilter !== "All") query = query.eq("employee_name", empFilter);

      const { data, error: receiptError, count } = await query;
      if (receiptError) throw receiptError;

      setDbReceipts(data || []);
      setTotalCount(count || 0);
    } catch (err) {
      setDbReceipts([]);
      setTotalCount(0);
      setError(err?.message || "Failed to load receipts.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEmployees();
  }, []);

  useEffect(() => {
    loadReceipts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterType, day, month, year, typeFilter, payFilter, empFilter, page]);

  useEffect(() => {
    setPage(1);
  }, [filterType, day, month, year, typeFilter, payFilter, empFilter]);

  const allReceipts = useMemo(() => {
    const ids = new Set((liveReceipts || []).map((r) => r.id));
    return [
      ...(liveReceipts || []),
      ...dbReceipts.filter((r) => !ids.has(r.id)),
    ];
  }, [dbReceipts, liveReceipts]);

  const visibleReceipts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allReceipts;

    return allReceipts.filter((r) => {
      const receiptNo = receiptLabel(r).toLowerCase();
      return (
        receiptNo.includes(q) ||
        String(r.id || "")
          .toLowerCase()
          .includes(q) ||
        String(r.receipt_number || "")
          .toLowerCase()
          .includes(q) ||
        String(r.employee_name || "")
          .toLowerCase()
          .includes(q) ||
        String(r.payment_reference || "")
          .toLowerCase()
          .includes(q) ||
        String(r.payment_method || r.payment || "")
          .toLowerCase()
          .includes(q) ||
        String(fmtDate(r.created_at || r.date))
          .toLowerCase()
          .includes(q)
      );
    });
  }, [allReceipts, search]);

  const summary = useMemo(() => {
    const sales = visibleReceipts.filter(
      (r) => (r.type || "Sale") !== "Refund",
    );
    const refunds = visibleReceipts.filter((r) => r.type === "Refund");
    const gross = sales.reduce((sum, r) => sum + Number(r.total || 0), 0);
    const refundTotal = refunds.reduce(
      (sum, r) => sum + Number(r.total || 0),
      0,
    );

    return {
      receipts: visibleReceipts.length,
      sales: sales.length,
      refunds: refunds.length,
      gross,
      net: gross - refundTotal,
    };
  }, [visibleReceipts]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const rows = exportRows(visibleReceipts);

  async function openReceipt(receipt) {
    setViewR(receipt);
    setViewItems([]);
    setItemsLoading(true);

    try {
      const { data, error: itemsError } = await supabase
        .from("receipt_items")
        .select("id, product_name, qty, unit_price, subtotal")
        .eq("receipt_id", receipt.id)
        .order("id", { ascending: true });

      if (itemsError) throw itemsError;
      setViewItems(data || []);
    } catch (err) {
      setError(err?.message || "Failed to load receipt items.");
    } finally {
      setItemsLoading(false);
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <h1 style={styles.title}>Receipts</h1>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <ExportButton
            onClick={() => dlCSV(rows, `receipts_${range.label}.csv`)}
          >
            ⬇ Export CSV
          </ExportButton>
          <ExportButton
            onClick={() =>
              dlDOC("Receipts", rows, `receipts_${range.label}.doc`)
            }
          >
            ⬇ Export DOC
          </ExportButton>
          <ExportButton danger onClick={() => dlPDF("Receipts", rows)}>
            ⬇ Export PDF
          </ExportButton>
        </div>
      </div>

      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.summaryGrid}>
        <SummaryCard
          label="Total Records"
          value={summary.receipts.toLocaleString()}
          accent={RED}
        />
        <SummaryCard
          label="Total Sales"
          value={summary.sales.toLocaleString()}
          accent={ORANGE}
        />
        <SummaryCard
          label="Total Sales Value"
          value={peso(summary.gross)}
          accent={ORANGE}
          valueColor={RED}
        />
      </div>

      <Card style={styles.tableCard}>
        <div style={{ padding: 22, borderBottom: `1px solid ${BORDER}` }}>
          <SearchField
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div style={styles.filtersGrid}>
            <FilterSelect
              label="Filter Type"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="all">All dates</option>
              <option value="day">By day</option>
              <option value="month">By month</option>
              <option value="year">By year</option>
            </FilterSelect>

            {filterType === "day" && (
              <div>
                <div
                  style={{
                    fontSize: 13,
                    color: "#374151",
                    fontWeight: 700,
                    marginBottom: 8,
                  }}
                >
                  Day
                </div>
                <input
                  type="date"
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                  style={styles.select}
                />
              </div>
            )}

            {filterType === "month" && (
              <div>
                <div
                  style={{
                    fontSize: 13,
                    color: "#374151",
                    fontWeight: 700,
                    marginBottom: 8,
                  }}
                >
                  Month
                </div>
                <input
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  style={styles.select}
                />
              </div>
            )}

            {filterType === "year" && (
              <div>
                <div
                  style={{
                    fontSize: 13,
                    color: "#374151",
                    fontWeight: 700,
                    marginBottom: 8,
                  }}
                >
                  Year
                </div>
                <input
                  type="number"
                  min="2020"
                  max="2100"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  style={styles.select}
                />
              </div>
            )}

            <FilterSelect
              label="Payment"
              value={payFilter}
              onChange={(e) => setPayFilter(e.target.value)}
            >
              <option>All</option>
              <option>Cash</option>
              <option>GCash</option>
              <option>Card</option>
              <option>Maya</option>
            </FilterSelect>

            <FilterSelect
              label="Cashier"
              value={empFilter}
              onChange={(e) => setEmpFilter(e.target.value)}
            >
              {employees.map((employee) => (
                <option key={employee}>{employee}</option>
              ))}
            </FilterSelect>

            <FilterSelect
              label="Type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option>All</option>
              <option>Sale</option>
              <option>Refund</option>
            </FilterSelect>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={styles.table}>
            <thead>
              <tr style={{ borderBottom: `2px solid ${BORDER}` }}>
                {[
                  "Date",
                  "Receipt #",
                  "Cashier",
                  "Type",
                  "Payment",
                  "Total",
                  "Change",
                  "Action",
                ].map((header) => (
                  <th key={header} style={styles.th}>
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={styles.empty}>
                    Loading receipts…
                  </td>
                </tr>
              ) : visibleReceipts.length === 0 ? (
                <tr>
                  <td colSpan={8} style={styles.empty}>
                    No receipts found.
                  </td>
                </tr>
              ) : (
                visibleReceipts.map((r) => (
                  <tr
                    key={r.id}
                    style={{ borderBottom: `1px solid ${BORDER}` }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "#fafafa";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "";
                    }}
                  >
                    <td style={styles.td}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <span style={{ color: "#9ca3af" }}>🗓️</span>
                        <span style={{ fontWeight: 700 }}>
                          {fmtDate(r.created_at || r.date)}
                        </span>
                      </div>
                    </td>
                    <td style={styles.td}>
                      <span style={styles.receiptPill}>{receiptLabel(r)}</span>
                    </td>
                    <td style={styles.td}>{r.employee_name || "—"}</td>
                    <td style={styles.td}>
                      <Badge
                        color={r.type === "Refund" ? "#ea580c" : "#16a34a"}
                      >
                        {r.type || "Sale"}
                      </Badge>
                    </td>
                    <td style={styles.td}>
                      {r.payment_method || r.payment || "—"}
                    </td>
                    <td style={{ ...styles.td, fontWeight: 900 }}>
                      {peso(r.total)}
                    </td>
                    <td style={styles.td}>
                      {peso(r.change_amount || r.change)}
                    </td>
                    <td style={styles.td}>
                      <button
                        onClick={() => openReceipt(r)}
                        style={styles.viewBtn}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div style={styles.pagination}>
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            style={styles.pageBtn}
          >
            ‹ Prev
          </button>
          <span style={{ color: MUTED, fontWeight: 800 }}>
            Page {page} of {totalPages} · {totalCount.toLocaleString()} total
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            style={styles.pageBtn}
          >
            Next ›
          </button>
        </div>
      </Card>

      <Modal
        open={!!viewR}
        onClose={() => setViewR(null)}
        title="Receipt Detail"
        maxWidth={440}
      >
        {viewR && (
          <div style={{ fontFamily: "DM Mono, monospace", fontSize: 13 }}>
            <div style={{ textAlign: "center", marginBottom: 12 }}>
              <div style={{ fontSize: 28, marginBottom: 4 }}>🐝</div>
              <div style={{ fontWeight: 900, color: RED, letterSpacing: 0.5 }}>
                JOLLIBEE EDSA KAMIAS
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: MUTED,
                  marginTop: 4,
                  lineHeight: 1.8,
                }}
              >
                {receiptLabel(viewR)}
                <br />
                {fmtDateTime(viewR.created_at || viewR.date)}
                <br />
                Cashier: {viewR.employee_name || "—"}
              </div>
            </div>

            <div
              style={{ borderTop: `1px dashed ${BORDER}`, marginBottom: 12 }}
            />

            {itemsLoading ? (
              <div style={{ textAlign: "center", padding: 20, color: MUTED }}>
                Loading items…
              </div>
            ) : viewItems.length === 0 ? (
              <div style={{ textAlign: "center", padding: 20, color: MUTED }}>
                No receipt items found.
              </div>
            ) : (
              viewItems.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 10,
                    marginBottom: 8,
                    fontSize: 12,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800 }}>{item.product_name}</div>
                    <div style={{ color: MUTED }}>
                      {peso(item.unit_price)} × {item.qty}
                    </div>
                  </div>
                  <div style={{ fontWeight: 900 }}>
                    {peso(
                      item.subtotal ??
                        Number(item.unit_price || 0) * Number(item.qty || 0),
                    )}
                  </div>
                </div>
              ))
            )}

            <div
              style={{
                borderTop: `1px dashed ${BORDER}`,
                marginTop: 12,
                paddingTop: 12,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontWeight: 900,
                  fontSize: 16,
                }}
              >
                <span>TOTAL</span>
                <span>{peso(viewR.total)}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12,
                  marginTop: 6,
                  color: MUTED,
                }}
              >
                <span>
                  Payment ({viewR.payment_method || viewR.payment || "—"})
                </span>
                <span>{peso(viewR.amount_paid || viewR.total)}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12,
                  marginTop: 4,
                  color: RED,
                  fontWeight: 900,
                }}
              >
                <span>Change</span>
                <span>{peso(viewR.change_amount || viewR.change)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

const styles = {
  body: {
    background: "#fff",
  },
  page: {
    padding: '22px',
    width: '100%',
    maxWidth: 'none',
    margin: 0,
    background: PAGE,
    minHeight: '100vh',
  },
  topBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    marginBottom: 20,
    flexWrap: "wrap",
  },
  title: {
    margin: 0,
    fontSize: 34,
    fontWeight: 900,
    color: TEXT,
  },
  error: {
    marginBottom: 16,
    background: RED_SOFT,
    color: "#991b1b",
    border: "1px solid #fecdd3",
    borderRadius: 14,
    padding: "12px 14px",
    fontWeight: 700,
  },
  summaryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(220px, 1fr))",
    gap: 18,
    marginBottom: 22,
  },
  tableCard: {
    background: PANEL,
    borderRadius: 22,
    border: `1px solid ${BORDER}`,
    overflow: "hidden",
    boxShadow: "0 8px 24px rgba(0,0,0,.04)",
  },
  filtersGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(180px, 1fr))",
    gap: 16,
    marginTop: 16,
  },
  select: {
    width: "100%",
    border: "1px solid #cfd5dd",
    borderRadius: 12,
    background: "#fff",
    padding: "11px 14px",
    fontSize: 14,
    color: TEXT,
    outline: "none",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: 14,
    minWidth: 980,
  },
  th: {
    padding: "16px 18px",
    textAlign: "left",
    fontWeight: 800,
    fontSize: 14,
    color: "#374151",
    background: "#f9fafb",
  },
  td: {
    padding: "15px 18px",
    color: TEXT,
    verticalAlign: "middle",
  },
  empty: {
    padding: 34,
    textAlign: "center",
    color: MUTED,
    fontWeight: 700,
  },
  receiptPill: {
    display: "inline-flex",
    alignItems: "center",
    padding: "6px 12px",
    borderRadius: 999,
    background: "#dbeafe",
    color: "#1d4ed8",
    fontWeight: 800,
    fontSize: 13,
  },
  viewBtn: {
    border: "none",
    background: "transparent",
    color: RED,
    fontWeight: 900,
    cursor: "pointer",
    fontSize: 13,
  },
  pagination: {
    padding: "14px 18px",
    borderTop: `1px solid ${BORDER}`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    background: "#fff",
    flexWrap: "wrap",
  },
  pageBtn: {
    border: `1px solid ${BORDER}`,
    background: "#fff",
    borderRadius: 10,
    padding: "10px 14px",
    fontWeight: 800,
    cursor: "pointer",
  },
};

export default PageCustomer;
