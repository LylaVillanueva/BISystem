import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { currentEmployee, peso } from "../lib/posHelpers";

const RED = "#ef000f";
const RED_DARK = "#c90a16";
const BG = "#f5f6f8";
const BORDER = "#e5e7eb";
const TEXT = "#111827";
const MUTED = "#667085";

const CAT_EMOJI = {
  Burger: "🍔",
  Burgers: "🍔",
  Chicken: "🍗",
  Chickenjoy: "🍗",
  Drinks: "🥤",
  Dessert: "🍦",
  Desserts: "🍦",
  Sides: "🍟",
  Meals: "🍱",
  Pasta: "🍝",
  Noodles: "🍝",
  "Burger Steak": "🍔",
  Breakfast: "🍳",
  Other: "🍽️",
  Uncategorized: "🍽️",
};

function categoryEmoji(category) {
  return CAT_EMOJI[category] || "🍽️";
}

function getProductState(product) {
  const isInactive = product?.is_active === false;
  const noStock = Number(product?.stock || 0) <= 0;

  if (isInactive) {
    return {
      disabled: true,
      badge: "Inactive",
      detail: "Deactivated in inventory",
    };
  }

  if (noStock) {
    return {
      disabled: true,
      badge: "No Stock",
      detail: "Out of stock",
    };
  }

  return {
    disabled: false,
    badge: "",
    detail: `Stock: ${Number(product?.stock || 0)}`,
  };
}

function computeVatIncludedBreakdown(total) {
  const gross = Number(total || 0);
  const subtotal = Number((gross / 1.12).toFixed(2));
  const taxAmount = Number((gross - subtotal).toFixed(2));
  return { subtotal, taxAmount, total: gross };
}


function Alert({ children }) {
  return (
    <div
      style={{
        marginBottom: 14,
        background: "#fff1f2",
        border: "1px solid #fecdd3",
        color: "#991b1b",
        borderRadius: 14,
        padding: "12px 14px",
        fontSize: 13,
        fontWeight: 800,
      }}
    >
      {children}
    </div>
  );
}

function Modal({ open, onClose, title, children, maxWidth = 560 }) {
  if (!open) return null;

  return (
    <div
      onMouseDown={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,.34)",
        zIndex: 60,
        display: "grid",
        placeItems: "center",
        padding: 18,
      }}
    >
      <div
        onMouseDown={(event) => event.stopPropagation()}
        style={{
          background: "#fff",
          width: `min(${maxWidth}px, 100%)`,
          maxHeight: "92vh",
          overflowY: "auto",
          borderRadius: 20,
          border: "1px solid #e5e7eb",
          boxShadow: "0 24px 70px rgba(0,0,0,.22)",
          padding: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 900 }}>{title}</h2>
          <button
            type="button"
            onClick={onClose}
            style={{
              border: 0,
              background: "transparent",
              fontSize: 24,
              lineHeight: 1,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ReceiptModal({ open, receipt, onClose, onNewOrder }) {
  const printRef = useRef(null);

  function printReceipt() {
    const content = printRef.current?.innerHTML || "";
    const win = window.open("", "_blank");
    if (!win) return;

    win.document.write(`
      <html>
        <head>
          <title>Receipt ${receipt?.receipt_number || ""}</title>
          <style>
            body { font-family: 'Courier New', monospace; font-size: 12px; max-width: 330px; margin: 0 auto; padding: 16px; color: #111; }
          </style>
        </head>
        <body>${content}</body>
      </html>
    `);
    win.document.close();
    win.print();
    win.close();
  }

  if (!open || !receipt) return null;

  const items = receipt.items || [];
  const date = new Date(receipt.created_at || Date.now());
  const dateStr = date.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const timeStr = date.toLocaleTimeString("en-PH", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const breakdown = computeVatIncludedBreakdown(receipt.total);

  return (
    <Modal open={open} onClose={onClose} title="Receipt" maxWidth={440}>
      <div
        ref={printRef}
        style={{ fontFamily: "Courier New, monospace", fontSize: 13 }}
      >
        <div style={{ textAlign: "center", marginBottom: 14 }}>
          <div style={{ fontSize: 28 }}>🐝</div>
          <div style={{ fontWeight: 900, fontSize: 16 }}>
            JOLLIBEE EDSA KAMIAS
          </div>
          <div style={{ fontSize: 11, color: "#777", lineHeight: 1.6 }}>
            EDSA Kamias, Quezon City
            <br />
            EDKAM Food Ventures
          </div>
          <div style={{ borderTop: "1px dashed #999", margin: "10px 0" }} />
          <div style={{ fontSize: 11, color: "#777" }}>
            Receipt #{receipt.receipt_number || "Pending"}
            <br />
            {dateStr} · {timeStr}
          </div>
          <div style={{ fontSize: 11, color: "#777" }}>
            Cashier: {receipt.employee_name || "Cashier"}
          </div>
        </div>

        <div style={{ borderTop: "1px dashed #999", marginBottom: 12 }} />

        {items.map((item, index) => (
          <div
            key={`${item.id || item.name}-${index}`}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 8,
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 800 }}>
                {item.name || item.product_name}
              </div>
              <div style={{ fontSize: 11, color: "#777" }}>
                {peso(item.unit_price)} × {item.qty}
              </div>
            </div>
            <div style={{ fontWeight: 900 }}>
              {peso(Number(item.unit_price || 0) * Number(item.qty || 0))}
            </div>
          </div>
        ))}

        <div style={{ borderTop: "1px dashed #999", margin: "12px 0" }} />

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 12,
            marginBottom: 4,
          }}
        >
          <span>Subtotal (VAT Exclusive)</span>
          <span>{peso(breakdown.subtotal)}</span>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 12,
            marginBottom: 4,
          }}
        >
          <span>VAT Included (12%)</span>
          <span>{peso(breakdown.taxAmount)}</span>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontWeight: 900,
            fontSize: 16,
            marginTop: 8,
            paddingTop: 8,
            borderTop: "1px solid #ddd",
          }}
        >
          <span>TOTAL</span>
          <span>{peso(receipt.total)}</span>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 6,
            fontSize: 12,
          }}
        >
          <span>Payment ({receipt.payment_method})</span>
          <span>{peso(receipt.amount_paid)}</span>
        </div>
        {Number(receipt.change_amount || 0) > 0 && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 12,
              color: "#126b2e",
              fontWeight: 800,
            }}
          >
            <span>Change</span>
            <span>{peso(receipt.change_amount)}</span>
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
        <button type="button" onClick={printReceipt} style={modalButton(RED)}>
          Print
        </button>
        <button
          type="button"
          onClick={onNewOrder}
          style={modalButton("#16a34a")}
        >
          New Order
        </button>
        <button type="button" onClick={onClose} style={modalGhostButton}>
          Close
        </button>
      </div>
    </Modal>
  );
}

function modalButton(background) {
  return {
    flex: 1,
    border: "none",
    background,
    color: "#fff",
    borderRadius: 12,
    padding: "12px 14px",
    fontWeight: 900,
    cursor: "pointer",
  };
}

const modalGhostButton = {
  flex: 1,
  border: `1px solid ${BORDER}`,
  background: "#fff",
  color: TEXT,
  borderRadius: 12,
  padding: "12px 14px",
  fontWeight: 900,
  cursor: "pointer",
};

function PaymentModal({ open, onClose, cart, session, onSuccess, total }) {
  const [method, setMethod] = useState("Cash");
  const [amountPaid, setAmountPaid] = useState("");
  const [reference, setReference] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const breakdown = computeVatIncludedBreakdown(total);
  const change = Math.max(0, Number(amountPaid || 0) - total);

  useEffect(() => {
    if (open) {
      setMethod("Cash");
      setAmountPaid("");
      setReference("");
      setError("");
    }
  }, [open]);

  async function saveReceipt() {
    setError("");

    if (!cart.length) {
      setError("Cart is empty.");
      return;
    }
    if (!method) {
      setError("Please select a payment method.");
      return;
    }
    if (method === "Cash" && Number(amountPaid || 0) < total) {
      setError("Amount paid must be equal to or higher than the total.");
      return;
    }

    setLoading(true);

    try {
      const employee = currentEmployee();
      const paidAmount = method === "Cash" ? Number(amountPaid) : total;

      const { data: receipt, error: receiptError } = await supabase
        .from("receipts")
        .insert({
          employee_id: employee?.employee_id || null,
          employee_name:
            employee?.employee_name ||
            employee?.name ||
            session?.user?.email?.split("@")[0] ||
            "Cashier",
          type: "Sale",
          payment_method: method,
          total,
          amount_paid: paidAmount,
          change_amount: method === "Cash" ? change : 0,
          payment_reference: reference || null,
        })
        .select()
        .single();

      if (receiptError) throw receiptError;

      const itemRows = cart.map((item) => ({
        receipt_id: receipt.id,
        product_id: item.id,
        product_name: item.name,
        qty: item.qty,
        unit_price: item.price,
      }));

      const { error: itemError } = await supabase
        .from("receipt_items")
        .insert(itemRows);
      if (itemError) throw itemError;

      onSuccess({
        ...receipt,
        items: cart.map((item) => ({
          id: item.id,
          name: item.name,
          product_name: item.name,
          unit_price: item.price,
          qty: item.qty,
        })),
      });
    } catch (err) {
      setError(err.message || "Failed to save receipt.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Payment Method" maxWidth={620}>
      <div
        style={{
          background: "#fff8e9",
          border: "1px solid #f2e0bd",
          borderRadius: 14,
          padding: 14,
          marginBottom: 16,
        }}
      >
        <div
          style={{
            fontSize: 12,
            color: "#777",
            marginBottom: 8,
            fontWeight: 900,
          }}
        >
          ORDER SUMMARY
        </div>
        {cart.map((item) => (
          <div
            key={item.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 10,
              fontSize: 13,
              marginBottom: 6,
            }}
          >
            <span>
              {item.name} × {item.qty}
            </span>
            <span style={{ fontWeight: 800 }}>
              {peso(Number(item.price || 0) * Number(item.qty || 0))}
            </span>
          </div>
        ))}
        <div
          style={{
            borderTop: "1px solid #e8d6b3",
            marginTop: 10,
            paddingTop: 10,
            display: "grid",
            gap: 6,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 13,
            }}
          >
            <span>Subtotal (VAT Exclusive)</span>
            <span>{peso(breakdown.subtotal)}</span>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 13,
            }}
          >
            <span>VAT Included (12%)</span>
            <span>{peso(breakdown.taxAmount)}</span>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontWeight: 900,
              fontSize: 16,
            }}
          >
            <span>Total to Pay</span>
            <span>{peso(total)}</span>
          </div>
        </div>
      </div>

      {error && <Alert>{error}</Alert>}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontWeight: 900, fontSize: 13, marginBottom: 10 }}>
            Select Payment Method
          </div>
          {["Cash", "GCash", "Card", "Maya"].map((paymentMethod) => (
            <button
              type="button"
              key={paymentMethod}
              onClick={() => setMethod(paymentMethod)}
              style={{
                display: "block",
                width: "100%",
                marginBottom: 8,
                padding: "11px 16px",
                border: `1.5px solid ${method === paymentMethod ? RED : "#ddd8d2"}`,
                borderRadius: 12,
                background: method === paymentMethod ? RED : "#fff",
                color: method === paymentMethod ? "#fff" : "#222",
                fontWeight: 800,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              {paymentMethod}
            </button>
          ))}
        </div>

        <div>
          {method === "Cash" && (
            <label style={modalLabel}>
              Amount Paid (₱)
              <input
                style={modalInput}
                type="number"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                placeholder="Enter amount"
              />
              {amountPaid && Number(amountPaid) >= total && (
                <div
                  style={{ marginTop: 8, color: "#166534", fontWeight: 800 }}
                >
                  Change: {peso(change)}
                </div>
              )}
            </label>
          )}

          <label style={modalLabel}>
            Reference # (optional)
            <input
              style={modalInput}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="GCash ref / card last 4"
            />
          </label>

          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button
              type="button"
              onClick={saveReceipt}
              disabled={loading}
              style={modalButton(RED)}
            >
              {loading ? "Saving…" : "Save Receipt"}
            </button>
            <button type="button" onClick={onClose} style={modalGhostButton}>
              Back
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

const modalLabel = {
  display: "grid",
  gap: 6,
  fontWeight: 800,
  color: "#777",
  marginBottom: 12,
};

const modalInput = {
  width: "100%",
  border: "1px solid #d1d5db",
  borderRadius: 12,
  background: "#fff",
  padding: "12px 14px",
  fontSize: 14,
  color: TEXT,
  boxSizing: "border-box",
};

function SearchBar({ value, onChange }) {
  return (
    <div style={{ position: "relative", marginBottom: 18, flexShrink: 0 }}>
      <span
        style={{
          position: "absolute",
          left: 14,
          top: "50%",
          transform: "translateY(-50%)",
          color: "#98a2b3",
          fontSize: 22,
          lineHeight: 1,
          pointerEvents: "none",
        }}
      >
        ⌕
      </span>
      <input
        value={value}
        onChange={onChange}
        placeholder="Search for items, SKU or category..."
        style={{
          width: "100%",
          height: 50,
          borderRadius: 14,
          border: "1.5px solid #d0d5dd",
          background: "#fff",
          padding: "0 16px 0 42px",
          fontSize: 14,
          outline: "none",
          color: TEXT,
          boxSizing: "border-box",
        }}
      />
    </div>
  );
}

function CategoryTabs({ tabs, activeCategory, onChange }) {
  return (
    <div
      style={{
        display: "flex",
        gap: 12,
        overflowX: "auto",
        paddingBottom: 6,
        marginBottom: 18,
        flexShrink: 0,
      }}
    >
      {tabs.map((category) => {
        const active = activeCategory === category;
        return (
          <button
            key={category}
            type="button"
            onClick={() => onChange(category)}
            style={{
              border: "none",
              background: active ? RED : "#fff",
              color: active ? "#fff" : "#344054",
              borderRadius: 14,
              height: 40,
              padding: "0 18px",
              fontWeight: 800,
              fontSize: 14,
              cursor: "pointer",
              boxShadow: active
                ? "0 8px 18px rgba(239,0,15,.18)"
                : "0 1px 2px rgba(16,24,40,.03)",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            {category}
          </button>
        );
      })}
    </div>
  );
}

function ProductCard({ product, onAdd }) {
  const state = getProductState(product);

  return (
    <div
      role="button"
      aria-disabled={state.disabled}
      onClick={() => {
        if (!state.disabled) onAdd(product);
      }}
      style={{
        width: "100%",
        textAlign: "left",
        background: "#fff",
        border: `1px solid ${state.disabled ? "#edeef0" : "#ebedf0"}`,
        borderRadius: 18,
        padding: "16px 16px 14px",
        cursor: state.disabled ? "not-allowed" : "pointer",
        opacity: state.disabled ? 0.52 : 1,
        boxShadow: "0 2px 8px rgba(16,24,40,.04)",
        pointerEvents: state.disabled ? "none" : "auto",
        userSelect: "none",
      }}
    >
      <div
        style={{
          height: 60,
          display: "grid",
          placeItems: "center",
          fontSize: 52,
          marginBottom: 12,
        }}
      >
        {categoryEmoji(product.category)}
      </div>

      <div style={{ minHeight: 96 }}>
        <div
          style={{
            color: TEXT,
            fontSize: 16,
            fontWeight: 900,
            lineHeight: 1.35,
            marginBottom: 16,
            minHeight: 44,
          }}
        >
          {product.name}
        </div>

        <div
          style={{ color: RED, fontWeight: 900, fontSize: 18, marginBottom: 8 }}
        >
          {peso(product.price)}
        </div>

        <div
          style={{
            color: state.badge === "Inactive" ? RED_DARK : MUTED,
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          {state.detail}
        </div>

        {state.badge ? (
          <div
            style={{
              marginTop: 10,
              display: "inline-flex",
              alignItems: "center",
              borderRadius: 999,
              padding: "5px 10px",
              background: state.badge === "Inactive" ? "#fff1f2" : "#f3f4f6",
              color: state.badge === "Inactive" ? RED_DARK : "#4b5563",
              fontSize: 12,
              fontWeight: 900,
            }}
          >
            {state.badge}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function OrderItem({ item, onUpdateQty, onRemove }) {
  return (
    <div
      style={{
        background: "#f8fafc",
        borderRadius: 16,
        padding: 14,
        marginBottom: 14,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 10,
          alignItems: "flex-start",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontWeight: 900,
              fontSize: 16,
              lineHeight: 1.35,
              color: TEXT,
            }}
          >
            {item.name}
          </div>
          <div
            style={{ marginTop: 4, color: RED, fontWeight: 900, fontSize: 16 }}
          >
            {peso(item.price)}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRemove(item.id)}
          style={{
            border: "none",
            background: "transparent",
            color: "#98a2b3",
            fontSize: 28,
            lineHeight: 1,
            cursor: "pointer",
            padding: 0,
          }}
          aria-label="Remove item"
        >
          ×
        </button>
      </div>

      <div
        style={{
          marginTop: 12,
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            type="button"
            onClick={() => onUpdateQty(item.id, -1)}
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              border: `1px solid #d0d5dd`,
              background: "#fff",
              fontSize: 24,
              lineHeight: 1,
              cursor: "pointer",
              color: TEXT,
            }}
          >
            −
          </button>

          <div
            style={{
              minWidth: 20,
              textAlign: "center",
              fontWeight: 900,
              fontSize: 18,
            }}
          >
            {item.qty}
          </div>

          <button
            type="button"
            onClick={() => onUpdateQty(item.id, 1)}
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              border: "none",
              background: RED,
              color: "#fff",
              fontSize: 24,
              lineHeight: 1,
              cursor: "pointer",
            }}
          >
            +
          </button>
        </div>

        <div style={{ fontWeight: 900, fontSize: 16, color: TEXT }}>
          {peso(Number(item.price || 0) * Number(item.qty || 0))}
        </div>
      </div>
    </div>
  );
}

export default function POS({
  products: propProducts,
  cart: propCart,
  setCart: propSetCart,
  setReceipts,
  session,
}) {
  const [dbProducts, setDbProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [localCart, setLocalCart] = useState([]);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [showPayment, setShowPayment] = useState(false);
  const [completedReceipt, setCompletedReceipt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const cart = propCart || localCart;
  const setCart = propSetCart || setLocalCart;

  async function loadProducts() {
    setLoading(true);
    setError("");

    try {
      const [productResult, categoryResult] = await Promise.all([
        supabase
          .from("products")
          .select("id, category_id, name, price, stock, is_active")
          .order("name", { ascending: true }),
        supabase
          .from("categories")
          .select("id, name")
          .order("name", { ascending: true }),
      ]);

      if (productResult.error) throw productResult.error;
      if (categoryResult.error) throw categoryResult.error;

      setDbProducts(productResult.data || []);
      setCategories(categoryResult.data || []);
    } catch (err) {
      setError(err.message || "Failed to load POS products.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );
  const dbById = useMemo(
    () => new Map(dbProducts.map((product) => [product.id, product])),
    [dbProducts],
  );

  const products = useMemo(() => {
    const source = propProducts?.length ? propProducts : dbProducts;

    return source.map((product) => {
      const inventoryState = dbById.get(product.id);

      const merged = inventoryState
        ? { ...product, ...inventoryState }
        : product;

      return {
        ...merged,
        category:
          merged.category ||
          categoryById.get(merged.category_id) ||
          "Uncategorized",
        price: Number(merged.price || 0),
        stock: Number(merged.stock || 0),
        is_active: merged.is_active !== false,
      };
    });
  }, [propProducts, dbProducts, dbById, categoryById]);

  const categoryTabs = useMemo(() => {
    const set = new Set(
      products.map((product) => product.category || "Uncategorized"),
    );
    return ["All", ...set];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = search.toLowerCase().trim();
    return products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        String(product.category || "")
          .toLowerCase()
          .includes(query);
      const matchesCategory =
        activeCategory === "All" || product.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, search, activeCategory]);

  const total = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0),
        0,
      ),
    [cart],
  );
  const breakdown = useMemo(() => computeVatIncludedBreakdown(total), [total]);
  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.qty || 0), 0),
    [cart],
  );

  const hasInactiveItems = useMemo(() => {
    return cart.some((item) => {
      const inventoryState = dbById.get(item.id);
      const current = inventoryState ? { ...item, ...inventoryState } : item;
      return current?.is_active === false || Number(current?.stock || 0) <= 0;
    });
  }, [cart, dbById]);

  function addToCart(product) {
    setError("");

    if (product?.is_active === false) {
      setError(
        `${product.name} is deactivated in inventory and cannot be added to cart.`,
      );
      return;
    }

    if (Number(product.stock || 0) <= 0) {
      setError(`${product.name} is out of stock and cannot be added to cart.`);
      return;
    }

    const existing = cart.find((item) => item.id === product.id);
    const nextQty = Number(existing?.qty || 0) + 1;

    if (nextQty > Number(product.stock || 0)) {
      setError(`Only ${product.stock} stock available for ${product.name}.`);
      return;
    }

    setCart((previous) => {
      const found = previous.find((item) => item.id === product.id);
      if (found) {
        return previous.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item,
        );
      }
      return [...previous, { ...product, qty: 1 }];
    });
  }

  function removeFromCart(id) {
    setCart((previous) => previous.filter((item) => item.id !== id));
  }

  function updateQty(id, delta) {
    setError("");

    const inventoryState = dbById.get(id);

    if (delta < 0) {
      const currentItem = cart.find((item) => item.id === id);
      if (currentItem && Number(currentItem.qty || 0) <= 1) {
        removeFromCart(id);
        return;
      }
    }

    setCart((previous) =>
      previous.map((item) => {
        if (item.id !== id) return item;

        const current = inventoryState ? { ...item, ...inventoryState } : item;

        if (current?.is_active === false) {
          setError(`${current.name} is deactivated in inventory.`);
          return item;
        }

        if (Number(current.stock || 0) <= 0) {
          setError(`${current.name} is out of stock.`);
          return item;
        }

        const nextQty = Math.max(1, item.qty + delta);

        if (nextQty > Number(current.stock || 0)) {
          setError(
            `Only ${current.stock} stock available for ${current.name}.`,
          );
          return item;
        }

        return {
          ...item,
          qty: nextQty,
          stock: current.stock,
          is_active: current.is_active,
        };
      }),
    );
  }

  function handlePaymentSuccess(receipt) {
    setShowPayment(false);
    setCompletedReceipt(receipt);
    setReceipts?.((previous) => [receipt, ...(previous || [])]);
    setCart([]);
    loadProducts();
  }

  function handleNewOrder() {
    setCart([]);
    setCompletedReceipt(null);
    setError("");
    loadProducts();
  }

  return (
    <div
      style={{
        background: BG,
        position: "fixed",
        top: "64px",
        left: 0,
        right: 0,
        bottom: 0,
        overflow: "hidden",
        zIndex: 1,
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) 360px",
          height: "100%",
        }}
      >
        <div
          style={{
            padding: "20px 24px 18px",
            borderRight: `1px solid ${BORDER}`,
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
            overflow: "hidden",
          }}
        >
          <div style={{ flexShrink: 0 }}>
            <h1
              style={{
                margin: 0,
                fontSize: 32,
                lineHeight: 1.2,
                fontWeight: 900,
                color: TEXT,
                marginBottom: 18,
              }}
            >
              Point of Sale
            </h1>

            {error && <Alert>{error}</Alert>}

            <SearchBar
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <CategoryTabs
              tabs={categoryTabs}
              activeCategory={activeCategory}
              onChange={setActiveCategory}
            />
          </div>

          <div
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              overscrollBehavior: "contain",
              paddingRight: 4,
            }}
          >
            {loading ? (
              <div style={{ padding: 24, color: MUTED, fontWeight: 700 }}>
                Loading products...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div style={{ padding: 24, color: MUTED, fontWeight: 700 }}>
                No items found.
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))",
                  gap: 16,
                  paddingBottom: 10,
                }}
              >
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAdd={addToCart}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <aside
          style={{
            background: "#fff",
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
            height: "100%",
            overflow: "hidden",
            position: "sticky",
            top: 0,
            alignSelf: "stretch",
          }}
        >
          <div
            style={{
              padding: "20px 24px 16px",
              borderBottom: `1px solid ${BORDER}`,
              flexShrink: 0,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ color: RED, fontSize: 26 }}>🛒</span>
                <h2
                  style={{
                    margin: 0,
                    fontSize: 22,
                    fontWeight: 900,
                    color: TEXT,
                  }}
                >
                  Order
                </h2>
              </div>

              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  background: RED,
                  color: "#fff",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 900,
                  fontSize: 15,
                }}
              >
                {cartCount}
              </div>
            </div>

            <div
              style={{
                marginTop: 8,
                color: MUTED,
                fontSize: 14,
                fontWeight: 500,
              }}
            >
              Transaction #13 ORDER
            </div>
          </div>

          <div
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              overscrollBehavior: "contain",
              padding: "18px 14px 16px",
            }}
          >
            {hasInactiveItems && (
              <div
                style={{
                  marginBottom: 12,
                  background: "#fff1f2",
                  border: "1px solid #fecdd3",
                  color: "#991b1b",
                  borderRadius: 14,
                  padding: "10px 12px",
                  fontSize: 13,
                  fontWeight: 800,
                }}
              >
                One or more cart items are unavailable or deactivated. Remove
                them before checkout.
              </div>
            )}

            {cart.length === 0 ? (
              <div
                style={{
                  height: "100%",
                  minHeight: 260,
                  display: "grid",
                  placeItems: "center",
                  textAlign: "center",
                  color: "#98a2b3",
                }}
              >
                <div>
                  <div
                    style={{ fontSize: 76, lineHeight: 1, marginBottom: 14 }}
                  >
                    🛒
                  </div>
                  <div style={{ fontWeight: 500, fontSize: 18 }}>
                    Your cart is empty
                  </div>
                </div>
              </div>
            ) : (
              cart.map((item) => (
                <OrderItem
                  key={item.id}
                  item={item}
                  onUpdateQty={updateQty}
                  onRemove={removeFromCart}
                />
              ))
            )}
          </div>

          <div
            style={{
              borderTop: `1px solid ${BORDER}`,
              padding: "18px 18px 20px",
              background: "#fff",
              flexShrink: 0,
            }}
          >
            <div style={{ display: "grid", gap: 10 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "#475467",
                  fontSize: 16,
                }}
              >
                <span>Subtotal (VAT Exclusive)</span>
                <span>{peso(breakdown.subtotal)}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "#475467",
                  fontSize: 16,
                }}
              >
                <span>VAT Included (12%)</span>
                <span>{peso(breakdown.taxAmount)}</span>
              </div>
            </div>

            <div
              style={{
                marginTop: 16,
                paddingTop: 16,
                borderTop: `1px solid ${BORDER}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ fontSize: 20, fontWeight: 900, color: TEXT }}>
                Total
              </div>
              <div style={{ fontSize: 20, fontWeight: 900, color: RED }}>
                {peso(total)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!cart.length) {
                  setError("Cart is empty.");
                  return;
                }
                if (hasInactiveItems) {
                  setError(
                    "One or more items in the cart are unavailable. Remove them first.",
                  );
                  return;
                }
                setShowPayment(true);
              }}
              disabled={!cart.length || hasInactiveItems}
              style={{
                marginTop: 18,
                width: "100%",
                height: 62,
                borderRadius: 14,
                border: "none",
                background: cart.length && !hasInactiveItems ? RED : "#d0d5dd",
                color: "#fff",
                fontWeight: 900,
                fontSize: 18,
                cursor:
                  cart.length && !hasInactiveItems ? "pointer" : "not-allowed",
                boxShadow:
                  cart.length && !hasInactiveItems
                    ? "0 12px 22px rgba(239,0,15,.18)"
                    : "none",
              }}
            >
              Checkout - {peso(total)}
            </button>
          </div>
        </aside>
      </div>

      <PaymentModal
        open={showPayment}
        onClose={() => setShowPayment(false)}
        cart={cart}
        session={session}
        onSuccess={handlePaymentSuccess}
        total={total}
      />

      <ReceiptModal
        open={!!completedReceipt}
        receipt={completedReceipt}
        onClose={() => setCompletedReceipt(null)}
        onNewOrder={handleNewOrder}
      />
    </div>
  );
}
