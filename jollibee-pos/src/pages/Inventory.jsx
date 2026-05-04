import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.VITE_SUPABASE_PROJECT_URL ||
  "";

const supabaseKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLIC_KEY ||
  "";

const supabase =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const RED = "#ef000f";
const RED_SOFT = "#fff1f2";
const RED_DARK = "#b91c1c";
const GREEN = "#16a34a";
const GREEN_SOFT = "#dcfce7";
const ORANGE = "#f59e0b";
const ORANGE_SOFT = "#fef3c7";
const BLUE = "#2563eb";
const BLUE_SOFT = "#dbeafe";
const PAGE = "#f5f6f8";
const PANEL = "#ffffff";
const BORDER = "#e5e7eb";
const TEXT = "#111827";
const MUTED = "#6b7280";

function peso(value) {
  return `₱${Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function stockStatus(product) {
  if (product.is_active === false) return "Inactive";
  const stock = Number(product.stock || 0);
  if (stock <= 0) return "Out of Stock";
  if (stock < 50) return "Low Stock";
  return "In Stock";
}

function statusTone(status) {
  if (status === "In Stock") return { bg: GREEN_SOFT, color: "#15803d" };
  if (status === "Low Stock") return { bg: ORANGE_SOFT, color: "#b45309" };
  if (status === "Out of Stock") return { bg: RED_SOFT, color: RED_DARK };
  if (status === "Inactive") return { bg: "#e5e7eb", color: "#4b5563" };
  return { bg: BLUE_SOFT, color: "#1d4ed8" };
}

function formatProductCode(index) {
  return `JB-${String(index + 1).padStart(3, "0")}`;
}

function downloadCSV(rows, filename) {
  if (!rows.length) return alert("No rows to export.");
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

function buildHTML(title, rows) {
  const headers = rows[0] ? Object.keys(rows[0]) : [];
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>
body{font-family:Arial,sans-serif;padding:24px;color:#222}
h1{margin:0 0 8px;color:${RED}}
p{margin:0 0 16px;color:#666}
table{width:100%;border-collapse:collapse;font-size:12px}
th,td{padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:left}
th{background:#f9fafb}
</style>
</head>
<body>
<h1>${title}</h1>
<p>Generated: ${new Date().toLocaleString("en-PH")}</p>
<table>
<thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
<tbody>
${rows.map((row) => `<tr>${headers.map((h) => `<td>${row[h] ?? ""}</td>`).join("")}</tr>`).join("")}
</tbody>
</table>
</body>
</html>`;
}

function downloadDOC(rows, title, filename) {
  if (!rows.length) return alert("No rows to export.");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([buildHTML(title, rows)], {
      type: "application/msword;charset=utf-8;",
    }),
  );
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

function printPDF(rows, title) {
  if (!rows.length) return alert("No rows to export.");
  const win = window.open("", "_blank");
  if (!win) return alert("Please allow popups to print/export PDF.");
  win.document.write(buildHTML(title, rows));
  win.document.close();
  win.focus();
  win.print();
}

function SummaryCard({ label, value, accent = RED, valueColor = TEXT }) {
  return (
    <div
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
    </div>
  );
}

function ExportButton({ children, onClick, danger = false }) {
  return (
    <button
      type="button"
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
        border: "1px solid #cfd5dd",
        borderRadius: 14,
        background: "#fff",
        padding: "12px 14px",
      }}
    >
      <span style={{ color: "#9ca3af", fontSize: 20 }}>⌕</span>
      <input
        value={value}
        onChange={onChange}
        placeholder="Search by name, category or status..."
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

function Badge({ children, tone }) {
  return (
    <span
      style={{
        display: "inline-flex",
        padding: "6px 12px",
        borderRadius: 999,
        fontWeight: 700,
        fontSize: 13,
        background: tone.bg,
        color: tone.color,
      }}
    >
      {children}
    </span>
  );
}

function ActionButton({ children, onClick, kind = "neutral" }) {
  const palettes = {
    neutral: { bg: "#fff", color: TEXT, border: BORDER },
    red: { bg: RED_SOFT, color: RED_DARK, border: "#fecdd3" },
    blue: { bg: BLUE_SOFT, color: "#1d4ed8", border: "#bfdbfe" },
    green: { bg: GREEN_SOFT, color: "#166534", border: "#bbf7d0" },
  };
  const palette = palettes[kind] || palettes.neutral;

  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        border: `1px solid ${palette.border}`,
        background: palette.bg,
        color: palette.color,
        borderRadius: 10,
        padding: "8px 12px",
        fontWeight: 800,
        fontSize: 12,
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}

function forecastLabel(forecast, isActive) {
  if (!isActive) return 'Inactive'
  if (!forecast) return 'No forecast'
  if (forecast.alert_status === 'critical') return 'Critical'
  if (forecast.alert_status === 'warning') return 'Warning'
  if (forecast.alert_status === 'healthy') return 'Healthy'
  if (forecast.alert_status === 'out_of_stock') return 'Out of Stock'
  if (forecast.alert_status === 'no_movement') return 'No Movement'
  return 'No forecast'
}

function forecastTone(label) {
  if (label === 'Critical') return { bg: '#fff1f2', color: '#b91c1c' }
  if (label === 'Warning') return { bg: '#fef3c7', color: '#b45309' }
  if (label === 'Healthy') return { bg: '#dcfce7', color: '#166534' }
  if (label === 'Inactive') return { bg: '#e5e7eb', color: '#4b5563' }
  return { bg: '#dbeafe', color: '#1d4ed8' }
}

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [activeFilter, setActiveFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [stockQty, setStockQty] = useState("");
  const [stockNote, setStockNote] = useState("Manual stock add");
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [productForm, setProductForm] = useState({
    category_id: "",
    name: "",
    price: "",
    cost: "",
    stock: "0",
    is_active: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function load() {
    setLoading(true);
    setError("");

    try {
      if (!supabase)
        throw new Error(
          "Missing Supabase env keys. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.",
        );

      const [productResult, categoryResult, forecastResult] = await Promise.all([
        supabase
          .from("products")
          .select(
            "id, category_id, name, price, cost, stock, is_active, created_at",
          )
          .order("name", { ascending: true }),
        supabase
          .from("categories")
          .select("id, name")
          .order("name", { ascending: true }),
        supabase.rpc("get_inventory_forecast_90d"),
      ]);

      if (productResult.error) throw productResult.error;
      if (categoryResult.error) throw categoryResult.error;
      if (forecastResult.error) throw forecastResult.error;

      const forecastByProductId = new Map(
        (forecastResult.data || []).map((row) => [row.product_id, row]),
      );

      setProducts(
        (productResult.data || []).map((product) => ({
          ...product,
          forecast: forecastByProductId.get(product.id) || null,
        })),
      );
      setCategories(categoryResult.data || []);
    } catch (err) {
      setError(err.message || "Failed to load products and inventory.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  const rows = useMemo(
    () =>
      products.map((product, index) => ({
        ...product,
        product_code: formatProductCode(index),
        category_name: categoryById.get(product.category_id) || "Uncategorized",
        stock_available: Number(product.stock || 0),
        availability: stockStatus(product),
      })),
    [products, categoryById],
  );

  const filteredRows = useMemo(() => {
    const query = search.toLowerCase().trim();

    return rows.filter((product) => {
      const matchesSearch =
        !query ||
        String(product.name || "")
          .toLowerCase()
          .includes(query) ||
        String(product.category_name || "")
          .toLowerCase()
          .includes(query) ||
        String(product.availability || "")
          .toLowerCase()
          .includes(query) ||
        String(product.product_code || "")
          .toLowerCase()
          .includes(query);

      const matchesCategory =
        categoryFilter === "All" || product.category_name === categoryFilter;

      const matchesStatus =
        statusFilter === "All" || product.availability === statusFilter;

      const matchesActive =
        activeFilter === "All" ||
        (activeFilter === "Active" && product.is_active !== false) ||
        (activeFilter === "Inactive" && product.is_active === false);

      return matchesSearch && matchesCategory && matchesStatus && matchesActive;
    });
  }, [rows, search, categoryFilter, statusFilter, activeFilter]);

  const summary = useMemo(() => {
    const activeProducts = rows.filter((row) => row.is_active !== false);
    return {
      total: rows.length,
      totalQty: rows.reduce(
        (sum, row) => sum + Number(row.stock_available || 0),
        0,
      ),
      active: activeProducts.length,
      inventoryValue: rows.reduce(
        (sum, row) =>
          sum + Number(row.stock_available || 0) * Number(row.price || 0),
        0,
      ),
    };
  }, [rows]);

  const exportRows = filteredRows.map((product) => ({
    product_id: product.product_code,
    category: product.category_name,
    product: product.name,
    availability: product.availability,
    stock_available: product.stock_available,
    price: Number(product.price || 0),
    cost: Number(product.cost || 0),
    active: product.is_active !== false ? "Yes" : "No",
    forecast_status: forecastLabel(product.forecast, product.is_active !== false),
    days_left:
      product.forecast?.projected_days_to_depletion != null
        ? Number(product.forecast.projected_days_to_depletion).toFixed(1)
        : "",
    daily_velocity:
      product.forecast?.blended_daily_velocity != null
        ? Number(product.forecast.blended_daily_velocity).toFixed(2)
        : "",
  }));

  async function createProduct(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setOk("");

    try {
      if (!supabase) throw new Error("Supabase is not configured.");
      if (!productForm.name.trim())
        throw new Error("Product name is required.");
      if (Number(productForm.price || 0) <= 0)
        throw new Error("Price must be greater than zero.");

      const { error: insertError } = await supabase.from("products").insert({
        category_id: productForm.category_id || null,
        name: productForm.name.trim(),
        price: Number(productForm.price || 0),
        cost: productForm.cost === "" ? null : Number(productForm.cost),
        stock: Number(productForm.stock || 0),
        is_active: productForm.is_active,
      });

      if (insertError) throw insertError;

      setOk("Product added.");
      setProductForm({
        category_id: "",
        name: "",
        price: "",
        cost: "",
        stock: "0",
        is_active: true,
      });
      setShowAddProduct(false);
      await load();
    } catch (err) {
      setError(err.message || "Failed to create product.");
    } finally {
      setSaving(false);
    }
  }

  async function addStock(event) {
    event.preventDefault();
    if (!selected) return;

    setSaving(true);
    setError("");
    setOk("");

    try {
      if (!supabase) throw new Error("Supabase is not configured.");

      const qty = Number(stockQty);
      if (!qty || qty <= 0)
        throw new Error("Quantity must be greater than zero.");

      const rpcResult = await supabase.rpc("add_product_stock", {
        p_product_id: selected.id,
        p_qty: qty,
        p_note: stockNote || "Manual stock add",
        p_employee_id: null,
      });

      if (rpcResult.error) {
        const newStock = Number(selected.stock || 0) + qty;
        const { error: updateError } = await supabase
          .from("products")
          .update({ stock: newStock })
          .eq("id", selected.id);
        if (updateError) throw updateError;

        await supabase.from("stock_movements").insert({
          product_id: selected.id,
          employee_id: null,
          movement_type: "IN",
          qty,
          note: stockNote || "Manual stock add",
        });
      }

      setOk(`Added ${qty} stock to ${selected.name}.`);
      setStockQty("");
      setStockNote("Manual stock add");
      setSelected(null);
      await load();
    } catch (err) {
      setError(err.message || "Failed to add stock.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleProduct(product) {
    setError("");
    setOk("");

    try {
      if (!supabase) throw new Error("Supabase is not configured.");

      const { error: updateError } = await supabase
        .from("products")
        .update({ is_active: product.is_active === false })
        .eq("id", product.id);

      if (updateError) throw updateError;
      setOk(
        product.is_active === false
          ? "Product activated."
          : "Product deactivated.",
      );
      await load();
    } catch (err) {
      setError(err.message || "Failed to update product.");
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <h1 style={styles.title}>Products</h1>
        <button
          type="button"
          style={styles.addBtn}
          onClick={() => setShowAddProduct((v) => !v)}
        >
          + Add Product
        </button>
      </div>

      {error && <div style={styles.error}>{error}</div>}
      {ok && <div style={styles.ok}>{ok}</div>}

      <div style={styles.summaryGrid}>
        <SummaryCard
          label="Total Records"
          value={summary.total.toLocaleString()}
          accent={RED}
        />
        <SummaryCard
          label="Total Quantity"
          value={summary.totalQty.toLocaleString()}
          accent={ORANGE}
        />
        <SummaryCard
          label="Active Products"
          value={summary.active.toLocaleString()}
          accent={BLUE}
        />
        <SummaryCard
          label="Inventory Value"
          value={peso(summary.inventoryValue)}
          accent={GREEN}
          valueColor={RED}
        />
      </div>

      {showAddProduct && (
        <div style={styles.addPanel}>
          <h2 style={{ margin: "0 0 14px" }}>Add Product</h2>
          <form onSubmit={createProduct} style={styles.addGrid}>
            <select
              style={styles.select}
              value={productForm.category_id}
              onChange={(e) =>
                setProductForm({ ...productForm, category_id: e.target.value })
              }
            >
              <option value="">Uncategorized</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <input
              style={styles.select}
              placeholder="Product name"
              value={productForm.name}
              onChange={(e) =>
                setProductForm({ ...productForm, name: e.target.value })
              }
            />
            <input
              style={styles.select}
              type="number"
              placeholder="Price"
              value={productForm.price}
              onChange={(e) =>
                setProductForm({ ...productForm, price: e.target.value })
              }
            />
            <input
              style={styles.select}
              type="number"
              placeholder="Cost"
              value={productForm.cost}
              onChange={(e) =>
                setProductForm({ ...productForm, cost: e.target.value })
              }
            />
            <input
              style={styles.select}
              type="number"
              placeholder="Initial stock"
              value={productForm.stock}
              onChange={(e) =>
                setProductForm({ ...productForm, stock: e.target.value })
              }
            />
            <button type="submit" style={styles.addBtn} disabled={saving}>
              {saving ? "Saving..." : "Save Product"}
            </button>
          </form>
        </div>
      )}

      <div style={styles.tableCard}>
        <div style={styles.toolbar}>
          <SearchField
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div style={styles.toolbarRow}>
            <FilterSelect
              label="Category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="All">All</option>
              {[...new Set(rows.map((row) => row.category_name))].map(
                (category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ),
              )}
            </FilterSelect>

            <FilterSelect
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
              <option value="Inactive">Inactive</option>
            </FilterSelect>

            <FilterSelect
              label="Visibility"
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="Active">Active only</option>
              <option value="Inactive">Inactive only</option>
            </FilterSelect>

            <div style={styles.exportWrap}>
              <ExportButton
                onClick={() =>
                  downloadCSV(exportRows, "products_inventory.csv")
                }
              >
                Export CSV
              </ExportButton>
              <ExportButton
                onClick={() =>
                  downloadDOC(
                    exportRows,
                    "Products & Inventory",
                    "products_inventory.doc",
                  )
                }
              >
                Export DOC
              </ExportButton>
              <ExportButton
                danger
                onClick={() => printPDF(exportRows, "Products & Inventory")}
              >
                Export PDF
              </ExportButton>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: selected ? "minmax(0,1fr) 360px" : "1fr",
            gap: 0,
          }}
        >
          <div style={{ overflowX: "auto" }}>
            <table style={styles.table}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                  {[
                    "Product ID",
                    "Name",
                    "Category",
                    "Price",
                    "Stock",
                    "Status",
                    "Daily Velocity",
                    "Days Left",
                    "Forecast",
                    "Actions",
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
                    <td style={styles.empty} colSpan="10">
                      Loading products...
                    </td>
                  </tr>
                ) : filteredRows.length ? (
                  filteredRows.map((product) => {
                    const tone = statusTone(product.availability);
                    const isInactive = product.is_active === false;
                    return (
                      <tr
                        key={product.id}
                        style={{
                          borderBottom: `1px solid ${BORDER}`,
                          cursor: "pointer",
                          background:
                            selected?.id === product.id ? "#fff8e9" : "#fff",
                        }}
                        onClick={() => setSelected(product)}
                      >
                        <td style={styles.td}>{product.product_code}</td>
                        <td style={styles.td}>
                          <b>{product.name}</b>
                        </td>
                        <td style={styles.td}>
                          <span
                            style={{
                              display: "inline-flex",
                              padding: "5px 12px",
                              borderRadius: 999,
                              fontWeight: 700,
                              fontSize: 13,
                              background: "#ffedd5",
                              color: "#c2410c",
                            }}
                          >
                            {product.category_name}
                          </span>
                        </td>
                        <td
                          style={{ ...styles.td, color: RED, fontWeight: 900 }}
                        >
                          {peso(product.price)}
                        </td>
                        <td style={{ ...styles.td, fontWeight: 800 }}>
                          {product.stock_available}
                        </td>
                        <td style={styles.td}>
                          <Badge tone={tone}>{product.availability}</Badge>
                        </td>
                        <td style={styles.td}>
                          {product.forecast?.blended_daily_velocity != null
                            ? Number(product.forecast.blended_daily_velocity).toFixed(2)
                            : "—"}
                        </td>
                        <td style={styles.td}>
                          {product.forecast?.projected_days_to_depletion != null
                            ? `${Number(product.forecast.projected_days_to_depletion).toFixed(1)} days`
                            : "—"}
                        </td>
                        <td style={styles.td}>
                          <Badge
                            tone={forecastTone(
                              forecastLabel(product.forecast, product.is_active !== false),
                            )}
                          >
                            {forecastLabel(product.forecast, product.is_active !== false)}
                          </Badge>
                        </td>
                        <td style={styles.td}>
                          <div
                            style={{
                              display: "flex",
                              gap: 8,
                              flexWrap: "wrap",
                            }}
                          >
                            <ActionButton
                              kind="blue"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelected(product);
                              }}
                            >
                              Add Stock
                            </ActionButton>
                            <ActionButton
                              kind={isInactive ? "green" : "red"}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleProduct(product);
                              }}
                            >
                              {isInactive ? "Activate" : "Deactivate"}
                            </ActionButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td style={styles.empty} colSpan="10">
                      No products found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {selected && (
            <div style={styles.sidePanel}>
              <h2 style={{ marginTop: 0, marginBottom: 12 }}>
                Product Actions
              </h2>
              <div style={{ fontWeight: 900, fontSize: 18 }}>
                {selected.name}
              </div>
              <div style={{ color: MUTED, marginTop: 6 }}>
                Current stock: <b>{selected.stock_available}</b>
              </div>
              <div style={{ marginTop: 8 }}>
                <Badge tone={statusTone(selected.availability)}>
                  {selected.availability}
                </Badge>
              </div>

              <div style={{ marginTop: 16, display: "grid", gap: 10 }}>
                <div style={{ fontWeight: 900, fontSize: 15 }}>Forecast</div>
                <div style={styles.forecastBox}>
                  <div style={styles.forecastRow}>
                    <span>Forecast Status</span>
                    <Badge
                      tone={forecastTone(
                        forecastLabel(selected.forecast, selected.is_active !== false),
                      )}
                    >
                      {forecastLabel(selected.forecast, selected.is_active !== false)}
                    </Badge>
                  </div>
                  <div style={styles.forecastRow}>
                    <span>Avg Daily Sales (90d)</span>
                    <b>
                      {selected.forecast?.avg_daily_sales_90d != null
                        ? Number(selected.forecast.avg_daily_sales_90d).toFixed(2)
                        : "—"}
                    </b>
                  </div>
                  <div style={styles.forecastRow}>
                    <span>Trend Velocity</span>
                    <b>
                      {selected.forecast?.trend_daily_velocity != null
                        ? Number(selected.forecast.trend_daily_velocity).toFixed(2)
                        : "—"}
                    </b>
                  </div>
                  <div style={styles.forecastRow}>
                    <span>Blended Velocity</span>
                    <b>
                      {selected.forecast?.blended_daily_velocity != null
                        ? Number(selected.forecast.blended_daily_velocity).toFixed(2)
                        : "—"}
                    </b>
                  </div>
                  <div style={styles.forecastRow}>
                    <span>Projected Days Left</span>
                    <b>
                      {selected.forecast?.projected_days_to_depletion != null
                        ? `${Number(selected.forecast.projected_days_to_depletion).toFixed(1)} days`
                        : "—"}
                    </b>
                  </div>
                  <div style={styles.forecastRow}>
                    <span>Projected Stock After 60d</span>
                    <b>
                      {selected.forecast?.projected_stock_after_60d != null
                        ? Number(selected.forecast.projected_stock_after_60d).toFixed(1)
                        : "—"}
                    </b>
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 8,
                  marginTop: 16,
                  flexWrap: "wrap",
                }}
              >
                <ActionButton
                  kind={selected.is_active === false ? "green" : "red"}
                  onClick={() => toggleProduct(selected)}
                >
                  {selected.is_active === false
                    ? "Activate Product"
                    : "Deactivate Product"}
                </ActionButton>
              </div>

              <form
                onSubmit={addStock}
                style={{ display: "grid", gap: 12, marginTop: 18 }}
              >
                <input
                  style={styles.select}
                  type="number"
                  min="1"
                  placeholder="Quantity to add"
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                />
                <input
                  style={styles.select}
                  placeholder="Note"
                  value={stockNote}
                  onChange={(e) => setStockNote(e.target.value)}
                />
                <button type="submit" style={styles.addBtn} disabled={saving}>
                  {saving ? "Saving..." : "Add Stock"}
                </button>
                <button
                  type="button"
                  style={styles.secondaryBtn}
                  onClick={() => setSelected(null)}
                >
                  Close
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    padding: "22px",
    width: "100%",
    maxWidth: "none",
    margin: 0,
    background: PAGE,
    minHeight: "100vh",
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
  addBtn: {
    border: "none",
    background: RED,
    color: "#fff",
    borderRadius: 14,
    padding: "12px 18px",
    fontWeight: 900,
    fontSize: 14,
    cursor: "pointer",
    boxShadow: "0 10px 20px rgba(239,0,15,.18)",
  },
  secondaryBtn: {
    border: `1px solid ${BORDER}`,
    background: "#fff",
    color: TEXT,
    borderRadius: 14,
    padding: "12px 18px",
    fontWeight: 800,
    fontSize: 14,
    cursor: "pointer",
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
  ok: {
    marginBottom: 16,
    background: GREEN_SOFT,
    color: "#166534",
    border: "1px solid #bbf7d0",
    borderRadius: 14,
    padding: "12px 14px",
    fontWeight: 700,
  },
  summaryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(220px, 1fr))",
    gap: 18,
    marginBottom: 22,
  },
  addPanel: {
    background: PANEL,
    borderRadius: 22,
    border: `1px solid ${BORDER}`,
    padding: 20,
    boxShadow: "0 8px 24px rgba(0,0,0,.04)",
    marginBottom: 18,
  },
  addGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(6, minmax(140px, 1fr))",
    gap: 12,
    alignItems: "center",
  },
  tableCard: {
    background: PANEL,
    borderRadius: 22,
    border: `1px solid ${BORDER}`,
    overflow: "hidden",
    boxShadow: "0 8px 24px rgba(0,0,0,.04)",
  },
  toolbar: {
    padding: 22,
    borderBottom: `1px solid ${BORDER}`,
  },
  toolbarRow: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(180px, 1fr))",
    gap: 16,
    marginTop: 16,
    alignItems: "end",
  },
  exportWrap: {
    display: "flex",
    gap: 10,
    justifyContent: "flex-end",
    alignItems: "center",
    gridColumn: "1 / -1",
    flexWrap: "wrap",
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
  sidePanel: {
    borderLeft: `1px solid ${BORDER}`,
    padding: 22,
    background: "#fff",
    position: "sticky",
    top: 16,
    alignSelf: "start",
  },
  forecastBox: {
    background: "#f9fafb",
    border: `1px solid ${BORDER}`,
    borderRadius: 14,
    padding: 14,
    display: "grid",
    gap: 10,
  },
  forecastRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    alignItems: "center",
    fontSize: 13,
    color: TEXT,
  },
};
