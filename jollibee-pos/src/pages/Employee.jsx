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
const RED_DARK = "#b91c1c";
const RED_SOFT = "#fff1f2";
const GREEN = "#16a34a";
const GREEN_SOFT = "#dcfce7";
const BLUE = "#2563eb";
const BLUE_SOFT = "#dbeafe";
const ORANGE = "#f59e0b";
const ORANGE_SOFT = "#fef3c7";
const PANEL = "#ffffff";
const PAGE = "#f5f6f8";
const BORDER = "#e5e7eb";
const TEXT = "#111827";
const MUTED = "#6b7280";

function peso(value) {
  return `₱${Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function fmtDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

function manilaToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const y = parts.find((p) => p.type === "year")?.value;
  const m = parts.find((p) => p.type === "month")?.value;
  const d = parts.find((p) => p.type === "day")?.value;
  return `${y}-${m}-${d}`;
}

function manilaMonth() {
  return manilaToday().slice(0, 7);
}

function manilaYear() {
  return manilaToday().slice(0, 4);
}

function filterLabel(mode, day, month, year) {
  if (mode === "day") return day;
  if (mode === "month") return month;
  if (mode === "year") return year;
  return "All dates";
}

function dateRangeFromFilter(mode, day, month, year) {
  if (mode === "day") {
    return {
      start: `${day}T00:00:00+08:00`,
      end: `${day}T23:59:59.999+08:00`,
    };
  }

  if (mode === "month") {
    const [y, m] = month.split("-").map(Number);
    const last = new Date(y, m, 0).getDate();
    return {
      start: `${month}-01T00:00:00+08:00`,
      end: `${month}-${String(last).padStart(2, "0")}T23:59:59.999+08:00`,
    };
  }

  if (mode === "year") {
    return {
      start: `${year}-01-01T00:00:00+08:00`,
      end: `${year}-12-31T23:59:59.999+08:00`,
    };
  }

  return null;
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
<tbody>${rows.map((row) => `<tr>${headers.map((h) => `<td>${row[h] ?? ""}</td>`).join("")}</tr>`).join("")}</tbody>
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

function makeUsername(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 30);
}

function generateStrongPassword(length = 14) {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const nums = "23456789";
  const syms = "!@#$%^&*_-+=";
  const all = upper + lower + nums + syms;

  let pwd = "";
  pwd += upper[Math.floor(Math.random() * upper.length)];
  pwd += lower[Math.floor(Math.random() * lower.length)];
  pwd += nums[Math.floor(Math.random() * nums.length)];
  pwd += syms[Math.floor(Math.random() * syms.length)];
  for (let i = 4; i < length; i += 1) {
    pwd += all[Math.floor(Math.random() * all.length)];
  }

  return pwd
    .split("")
    .sort(() => Math.random() - 0.5)
    .join("");
}

function validatePassword(password) {
  if (password.length < 12) return "Password must be at least 12 characters.";
  if (!/[A-Z]/.test(password))
    return "Password must include at least 1 uppercase letter.";
  if (!/[a-z]/.test(password))
    return "Password must include at least 1 lowercase letter.";
  if (!/[0-9]/.test(password))
    return "Password must include at least 1 number.";
  if (!/[^A-Za-z0-9]/.test(password))
    return "Password must include at least 1 special character.";
  return "";
}

function DateFilters({
  mode,
  setMode,
  day,
  setDay,
  month,
  setMonth,
  year,
  setYear,
}) {
  return (
    <div style={styles.filters}>
      <select
        style={styles.select}
        value={mode}
        onChange={(e) => setMode(e.target.value)}
      >
        <option value="day">Sales by day</option>
        <option value="month">Sales by month</option>
        <option value="year">Sales by year</option>
        <option value="all">All sales dates</option>
      </select>
      {mode === "day" && (
        <input
          style={styles.input}
          type="date"
          value={day}
          onChange={(e) => setDay(e.target.value)}
        />
      )}
      {mode === "month" && (
        <input
          style={styles.input}
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />
      )}
      {mode === "year" && (
        <input
          style={{ ...styles.input, width: 120 }}
          type="number"
          min="2000"
          max="2100"
          value={year}
          onChange={(e) => setYear(e.target.value)}
        />
      )}
    </div>
  );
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

function Badge({ children, tone = "neutral" }) {
  const tones = {
    neutral: { bg: "#f3f4f6", color: "#374151" },
    red: { bg: RED_SOFT, color: RED_DARK },
    green: { bg: GREEN_SOFT, color: "#166534" },
    blue: { bg: BLUE_SOFT, color: "#1d4ed8" },
    orange: { bg: ORANGE_SOFT, color: "#b45309" },
  };
  const current = tones[tone] || tones.neutral;

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "6px 12px",
        borderRadius: 999,
        fontWeight: 700,
        fontSize: 13,
        background: current.bg,
        color: current.color,
      }}
    >
      {children}
    </span>
  );
}

export default function Employee() {
  const [employees, setEmployees] = useState([]);
  const [roles, setRoles] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("month");
  const [day, setDay] = useState(manilaToday());
  const [month, setMonth] = useState(manilaMonth());
  const [year, setYear] = useState(manilaYear());
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    role_name: "Cashier",
    username: "",
    temp_password: "",
    confirm_password: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function loadEmployeesAndRoles() {
    const [employeeResult, roleResult, accountResult] = await Promise.all([
      supabase
        .from("employees")
        .select("id, role_id, name, email, phone, is_active, created_at")
        .order("name", { ascending: true }),
      supabase
        .from("roles")
        .select("id, name, access")
        .order("name", { ascending: true }),
      supabase
        .from("employee_accounts")
        .select(
          "id, employee_id, role_id, username, access_level, is_active, must_change_password, created_at",
        ),
    ]);

    if (employeeResult.error) throw employeeResult.error;
    if (roleResult.error) throw roleResult.error;

    setEmployees(employeeResult.data || []);
    setRoles(roleResult.data || []);

    if (accountResult.error) {
      if (accountResult.error.code === "42P01") setAccounts([]);
      else throw accountResult.error;
    } else {
      setAccounts(accountResult.data || []);
    }
  }

  async function loadReceipts() {
    const range = dateRangeFromFilter(mode, day, month, year);
    let query = supabase
      .from("receipts")
      .select("id, employee_id, employee_name, type, total, created_at")
      .order("created_at", { ascending: false })
      .limit(10000);

    if (range)
      query = query.gte("created_at", range.start).lt("created_at", range.end);

    const { data, error: receiptError } = await query;
    if (receiptError) throw receiptError;
    setReceipts(data || []);
  }

  async function load() {
    setLoading(true);
    setError("");

    try {
      if (!supabase)
        throw new Error(
          "Missing Supabase env keys. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.",
        );
      await Promise.all([loadEmployeesAndRoles(), loadReceipts()]);
    } catch (err) {
      setError(err.message || "Failed to load employees.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [mode, day, month, year]);

  const roleById = useMemo(
    () => new Map(roles.map((role) => [role.id, role])),
    [roles],
  );
  const accountByEmployeeId = useMemo(
    () => new Map(accounts.map((account) => [account.employee_id, account])),
    [accounts],
  );

  const employeeList = useMemo(
    () =>
      employees
        .filter((employee) => {
          const account = accountByEmployeeId.get(employee.id);

          // Hide employees that were deactivated.
          // If an account exists and it is inactive, hide it too.
          return employee.is_active !== false && account?.is_active !== false;
        })
        .map((employee) => {
          const role = roleById.get(employee.role_id);
          const account = accountByEmployeeId.get(employee.id);

          return {
            ...employee,
            role_name: role?.name || "No Role",
            access: account?.access_level || role?.access || "-",
            username: account?.username || "-",
            account_id: account?.id || null,
            account_active: account
              ? account.is_active === false
                ? "No"
                : "Yes"
              : "No account",
            employee_active: employee.is_active === false ? "No" : "Yes",
          };
        }),
    [employees, roleById, accountByEmployeeId],
  );

  const sales = useMemo(() => {
    const map = new Map(
      employeeList.map((employee) => [
        employee.id,
        {
          employee_id: employee.id,
          name: employee.name,
          role: employee.role_name,
          gross: 0,
          refunds: 0,
          discounts: 0,
          net: 0,
          receipts: 0,
        },
      ]),
    );

    receipts.forEach((receipt) => {
      let row = receipt.employee_id ? map.get(receipt.employee_id) : null;

      if (!row && receipt.employee_name) {
        const match = employeeList.find(
          (employee) =>
            employee.name?.toLowerCase().trim() ===
            receipt.employee_name?.toLowerCase().trim(),
        );
        if (match) row = map.get(match.id);
      }

      if (!row) return;

      const total = Number(receipt.total || 0);
      if (receipt.type === "Refund") {
        row.refunds += total;
      } else {
        row.gross += total;
        row.receipts += 1;
      }
      row.net = row.gross - row.refunds - row.discounts;
    });

    return [...map.values()].sort(
      (a, b) => b.net - a.net || a.name.localeCompare(b.name),
    );
  }, [employeeList, receipts]);

  const filteredEmployees = useMemo(() => {
    const query = search.toLowerCase().trim();
    if (!query) return employeeList;

    return employeeList.filter(
      (employee) =>
        employee.name.toLowerCase().includes(query) ||
        employee.role_name.toLowerCase().includes(query) ||
        String(employee.username).toLowerCase().includes(query) ||
        String(employee.email || "")
          .toLowerCase()
          .includes(query),
    );
  }, [employeeList, search]);

  const summary = useMemo(
    () => ({
      totalEmployees: employeeList.length,
      activeEmployees: employeeList.filter(
        (employee) => employee.employee_active === "Yes",
      ).length,
      accountCount: employeeList.filter((employee) => employee.account_id)
        .length,
      totalNetSales: sales.reduce((sum, row) => sum + Number(row.net || 0), 0),
    }),
    [employeeList, sales],
  );

  const employeeExportRows = filteredEmployees.map((employee) => ({
    name: employee.name,
    username: employee.username,
    role: employee.role_name,
    access: employee.access,
    employee_active: employee.employee_active,
    account_active: employee.account_active,
    email: employee.email || "",
    phone: employee.phone || "",
    created_at: fmtDate(employee.created_at),
  }));

  const salesExportRows = sales.map((row) => ({
    name: row.name,
    role: row.role,
    gross_sales: row.gross,
    refunds: row.refunds,
    discounts: row.discounts,
    net_sales: row.net,
    receipts: row.receipts,
    filter: filterLabel(mode, day, month, year),
  }));

  function setFormValue(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function generatePasswordIntoForm() {
    const pwd = generateStrongPassword();
    setForm((prev) => ({ ...prev, temp_password: pwd, confirm_password: pwd }));
  }

  async function createEmployee(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setOk("");

    try {
      if (!supabase) throw new Error("Supabase is not configured.");
      if (!form.name.trim()) throw new Error("Employee name is required.");

      const username = (
        form.username.trim() || makeUsername(form.name)
      ).toLowerCase();
      if (!/^[a-z0-9._-]{4,30}$/.test(username)) {
        throw new Error(
          "Username must be 4–30 characters and use only lowercase letters, numbers, dots, underscores, or hyphens.",
        );
      }

      if (!form.temp_password)
        throw new Error("A strong temporary password is required.");
      const passwordIssue = validatePassword(form.temp_password);
      if (passwordIssue) throw new Error(passwordIssue);
      if (form.temp_password !== form.confirm_password)
        throw new Error("Passwords do not match.");

      const rpcResult = await supabase.rpc("create_employee_with_account", {
        p_name: form.name.trim(),
        p_role_name: form.role_name,
        p_email: form.email.trim() || null,
        p_phone: form.phone.trim() || null,
        p_username: username,
        p_temp_password: form.temp_password,
      });

      if (rpcResult.error) {
        if (rpcResult.error.code !== "42883") throw rpcResult.error;

        const role = roles.find((item) => item.name === form.role_name);
        if (!role) throw new Error("Selected role not found.");

        const employeeInsert = await supabase
          .from("employees")
          .insert({
            role_id: role.id,
            name: form.name.trim(),
            email: form.email.trim() || null,
            phone: form.phone.trim() || null,
            is_active: true,
          })
          .select()
          .single();

        if (employeeInsert.error) throw employeeInsert.error;

        // ✅ FIX: was "password", now correctly "password_hash" to match the DB column
        const accountInsert = await supabase.from("employee_accounts").insert({
          employee_id: employeeInsert.data.id,
          role_id: role.id,
          username,
          password_hash: form.temp_password,
          access_level: role.access,
          must_change_password: true,
          is_active: true,
        });

        if (accountInsert.error) throw accountInsert.error;
      }

      setOk(
        `Account created for ${form.name.trim()}. Temporary password set successfully.`,
      );
      setForm({
        name: "",
        email: "",
        phone: "",
        role_name: roles[0]?.name || "Cashier",
        username: "",
        temp_password: "",
        confirm_password: "",
      });
      await load();
    } catch (err) {
      setError(err.message || "Failed to create employee account.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteEmployee(employee) {
    const confirmed = window.confirm(
      `Deactivate ${employee.name}? They will no longer be able to log in, but sales history will stay safe.`,
    );
    if (!confirmed) return;

    setSaving(true);
    setError("");
    setOk("");

    try {
      const rpcResult = await supabase.rpc("deactivate_employee", {
        p_employee_id: employee.id,
      });

      if (rpcResult.error) {
        if (rpcResult.error.code !== "42883") throw rpcResult.error;

        const accountDelete = await supabase
          .from("employee_accounts")
          .delete()
          .eq("employee_id", employee.id);
        if (accountDelete.error && accountDelete.error.code !== "42P01")
          throw accountDelete.error;

        const employeeDelete = await supabase
          .from("employees")
          .delete()
          .eq("id", employee.id);
        if (employeeDelete.error) throw employeeDelete.error;
      }

      setOk(`${employee.name} was deactivated successfully.`);
      await load();
    } catch (err) {
      setError(err.message || "Failed to deactivate employee.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <div>
          <h1 style={styles.title}>Employees</h1>
          <p style={styles.sub}>
            Employee list, account creation, role access, and sales come from
            the database.
          </p>
        </div>
        <button style={styles.ghostBtn} onClick={load}>
          Refresh
        </button>
      </div>

      {error && <div style={styles.error}>{error}</div>}
      {ok && <div style={styles.ok}>{ok}</div>}

      <div style={styles.summaryGrid}>
        <SummaryCard
          label="Total Employees"
          value={summary.totalEmployees.toLocaleString()}
          accent={RED}
        />
        <SummaryCard
          label="Active Employees"
          value={summary.activeEmployees.toLocaleString()}
          accent={GREEN}
        />
        <SummaryCard
          label="Accounts Created"
          value={summary.accountCount.toLocaleString()}
          accent={BLUE}
        />
        <SummaryCard
          label="Net Sales"
          value={peso(summary.totalNetSales)}
          accent={ORANGE}
          valueColor={RED}
        />
      </div>

      <div style={styles.card}>
        <div style={styles.sectionHead}>
          <div>
            <h2 style={styles.h2}>Create Employee Account</h2>
            <p style={styles.sub}>
              This form enforces stronger account credentials and role-based
              access.
            </p>
          </div>
          <button
            type="button"
            style={styles.generateBtn}
            onClick={generatePasswordIntoForm}
          >
            Generate Strong Password
          </button>
        </div>

        <div style={styles.passwordNote}>
          Serious account rules: minimum 12 characters, with uppercase,
          lowercase, number, and special character. New accounts are marked to
          change password on first use.
        </div>

        <form onSubmit={createEmployee} style={styles.formGrid}>
          <input
            style={styles.input}
            placeholder="Full name"
            value={form.name}
            onChange={(e) => {
              const name = e.target.value;
              setForm((prev) => ({
                ...prev,
                name,
                username: prev.username ? prev.username : makeUsername(name),
              }));
            }}
          />
          <select
            style={styles.select}
            value={form.role_name}
            onChange={(e) => setFormValue("role_name", e.target.value)}
          >
            {roles.map((role) => (
              <option key={role.id} value={role.name}>
                {role.name} — {role.access}
              </option>
            ))}
          </select>
          <input
            style={styles.input}
            placeholder="Email"
            value={form.email}
            onChange={(e) => setFormValue("email", e.target.value)}
          />
          <input
            style={styles.input}
            placeholder="Phone"
            value={form.phone}
            onChange={(e) => setFormValue("phone", e.target.value)}
          />
          <input
            style={styles.input}
            placeholder="Username"
            value={form.username}
            onChange={(e) =>
              setFormValue("username", e.target.value.toLowerCase())
            }
          />
          <div style={{ display: "grid", gap: 8 }}>
            <input
              style={styles.input}
              type={showPassword ? "text" : "password"}
              placeholder="Temporary password"
              value={form.temp_password}
              onChange={(e) => setFormValue("temp_password", e.target.value)}
            />
            <button
              type="button"
              style={styles.linkBtn}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? "Hide password" : "Show password"}
            </button>
          </div>
          <input
            style={styles.input}
            type={showPassword ? "text" : "password"}
            placeholder="Confirm password"
            value={form.confirm_password}
            onChange={(e) => setFormValue("confirm_password", e.target.value)}
          />
          <button style={styles.primaryBtn} disabled={saving}>
            {saving ? "Saving..." : "Create Secure Account"}
          </button>
        </form>
      </div>

      <div style={{ marginTop: 24 }}>
        <div style={styles.sectionTitleRow}>
          <div>
            <h2 style={styles.h2}>Sales by Employee</h2>
            <p style={styles.sub}>
              Filter: {filterLabel(mode, day, month, year)}
            </p>
          </div>
          <div style={styles.actionRow}>
            <button
              style={styles.smallRedBtn}
              onClick={() => downloadCSV(salesExportRows, "employee_sales.csv")}
            >
              Sales CSV
            </button>
            <button
              style={styles.smallRedBtn}
              onClick={() =>
                downloadDOC(
                  salesExportRows,
                  "Employee Sales",
                  "employee_sales.doc",
                )
              }
            >
              Sales DOC
            </button>
            <button
              style={styles.smallRedBtn}
              onClick={() => printPDF(salesExportRows, "Employee Sales")}
            >
              Sales PDF
            </button>
          </div>
        </div>

        <DateFilters
          mode={mode}
          setMode={setMode}
          day={day}
          setDay={setDay}
          month={month}
          setMonth={setMonth}
          year={year}
          setYear={setYear}
        />

        <div style={styles.tableCard}>
          <div style={{ overflowX: "auto" }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Role</th>
                  <th style={styles.th}>Gross Sales</th>
                  <th style={styles.th}>Refunds</th>
                  <th style={styles.th}>Discounts</th>
                  <th style={styles.th}>Net Sales</th>
                  <th style={styles.th}>Receipts</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td style={styles.empty} colSpan="7">
                      Loading employees...
                    </td>
                  </tr>
                ) : sales.length ? (
                  sales.map((row) => (
                    <tr key={row.employee_id}>
                      <td style={styles.td}>
                        <b>{row.name}</b>
                      </td>
                      <td style={styles.td}>{row.role}</td>
                      <td style={styles.td}>{peso(row.gross)}</td>
                      <td style={styles.td}>{peso(row.refunds)}</td>
                      <td style={styles.td}>{peso(row.discounts)}</td>
                      <td style={styles.td}>
                        <b>{peso(row.net)}</b>
                      </td>
                      <td style={styles.td}>{row.receipts}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td style={styles.empty} colSpan="7">
                      No employees found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 28 }}>
        <div style={styles.sectionTitleRow}>
          <div>
            <h2 style={styles.h2}>Employee List</h2>
            <p style={styles.sub}>
              Search employee name, username, role, or email.
            </p>
          </div>
          <div style={styles.actionRow}>
            <button
              style={styles.smallRedBtn}
              onClick={() => downloadCSV(employeeExportRows, "employees.csv")}
            >
              Employees CSV
            </button>
            <button
              style={styles.smallRedBtn}
              onClick={() =>
                downloadDOC(employeeExportRows, "Employees", "employees.doc")
              }
            >
              Employees DOC
            </button>
            <button
              style={styles.smallRedBtn}
              onClick={() => printPDF(employeeExportRows, "Employees")}
            >
              Employees PDF
            </button>
          </div>
        </div>

        <div style={styles.searchWrap}>
          <input
            style={{ ...styles.input, minWidth: 320 }}
            placeholder="Search name, username, role, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div style={styles.tableCard}>
          <div style={{ overflowX: "auto" }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Username</th>
                  <th style={styles.th}>Role</th>
                  <th style={styles.th}>Access</th>
                  <th style={styles.th}>Employee Active</th>
                  <th style={styles.th}>Account Active</th>
                  <th style={styles.th}>Email</th>
                  <th style={styles.th}>Phone</th>
                  <th style={styles.th}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.length ? (
                  filteredEmployees.map((employee) => (
                    <tr key={employee.id}>
                      <td style={styles.td}>
                        <b>{employee.name}</b>
                      </td>
                      <td style={styles.td}>{employee.username}</td>
                      <td style={styles.td}>{employee.role_name}</td>
                      <td style={styles.td}>
                        <Badge tone="blue">{employee.access}</Badge>
                      </td>
                      <td style={styles.td}>
                        <Badge
                          tone={
                            employee.employee_active === "Yes" ? "green" : "red"
                          }
                        >
                          {employee.employee_active}
                        </Badge>
                      </td>
                      <td style={styles.td}>
                        <Badge
                          tone={
                            employee.account_active === "Yes"
                              ? "green"
                              : employee.account_active === "No"
                                ? "red"
                                : "neutral"
                          }
                        >
                          {employee.account_active}
                        </Badge>
                      </td>
                      <td style={styles.td}>{employee.email || "-"}</td>
                      <td style={styles.td}>{employee.phone || "-"}</td>
                      <td style={styles.td}>
                        <button
                          style={styles.deleteBtn}
                          disabled={saving}
                          onClick={() => deleteEmployee(employee)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td style={styles.empty} colSpan="9">
                      No employee matched your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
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
    flexWrap: "wrap",
    marginBottom: 20,
  },
  title: {
    margin: 0,
    fontSize: 34,
    fontWeight: 900,
    color: TEXT,
  },
  sub: {
    margin: "6px 0 0",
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
    background: "#fff",
    color: TEXT,
    borderRadius: 14,
    padding: "12px 16px",
    fontWeight: 800,
    cursor: "pointer",
  },
  primaryBtn: {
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
  generateBtn: {
    border: "none",
    background: BLUE,
    color: "#fff",
    borderRadius: 14,
    padding: "12px 16px",
    fontWeight: 800,
    cursor: "pointer",
    boxShadow: "0 10px 20px rgba(37,99,235,.15)",
  },
  smallRedBtn: {
    border: "none",
    background: RED,
    color: "#fff",
    borderRadius: 12,
    padding: "10px 14px",
    fontWeight: 800,
    cursor: "pointer",
    boxShadow: "0 10px 16px rgba(239,0,15,.14)",
  },
  deleteBtn: {
    border: "none",
    background: RED_SOFT,
    color: RED_DARK,
    borderRadius: 10,
    padding: "8px 12px",
    fontWeight: 800,
    fontSize: 12,
    cursor: "pointer",
  },
  linkBtn: {
    border: "none",
    background: "transparent",
    color: BLUE,
    padding: 0,
    textAlign: "left",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 12,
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
  card: {
    background: PANEL,
    borderRadius: 22,
    border: `1px solid ${BORDER}`,
    padding: 22,
    boxShadow: "0 8px 24px rgba(0,0,0,.04)",
  },
  sectionHead: {
    display: "flex",
    justifyContent: "space-between",
    gap: 16,
    alignItems: "flex-start",
    flexWrap: "wrap",
    marginBottom: 16,
  },
  passwordNote: {
    background: "#fff7ed",
    border: "1px solid #fed7aa",
    color: "#9a3412",
    borderRadius: 14,
    padding: "12px 14px",
    fontWeight: 700,
    fontSize: 13,
    marginBottom: 16,
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(180px, 1fr))",
    gap: 14,
    alignItems: "start",
  },
  filters: {
    display: "flex",
    gap: 10,
    flexWrap: "wrap",
    marginTop: 12,
    marginBottom: 14,
  },
  sectionTitleRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 16,
    flexWrap: "wrap",
    marginBottom: 10,
  },
  actionRow: {
    display: "flex",
    gap: 10,
    flexWrap: "wrap",
  },
  searchWrap: {
    display: "flex",
    gap: 10,
    flexWrap: "wrap",
    marginBottom: 14,
  },
  input: {
    width: "100%",
    border: "1px solid #cfd5dd",
    borderRadius: 12,
    background: "#fff",
    padding: "12px 14px",
    fontSize: 14,
    color: TEXT,
    outline: "none",
  },
  select: {
    width: "100%",
    border: "1px solid #cfd5dd",
    borderRadius: 12,
    background: "#fff",
    padding: "12px 14px",
    fontSize: 14,
    color: TEXT,
    outline: "none",
  },
  tableCard: {
    background: PANEL,
    borderRadius: 22,
    border: `1px solid ${BORDER}`,
    overflow: "hidden",
    boxShadow: "0 8px 24px rgba(0,0,0,.04)",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: 980,
  },
  th: {
    padding: "16px 18px",
    textAlign: "left",
    fontWeight: 800,
    fontSize: 14,
    color: "#374151",
    background: "#f9fafb",
    borderBottom: `1px solid ${BORDER}`,
  },
  td: {
    padding: "15px 18px",
    color: TEXT,
    borderBottom: `1px solid ${BORDER}`,
    verticalAlign: "middle",
  },
  empty: {
    padding: 34,
    textAlign: "center",
    color: MUTED,
    fontWeight: 700,
  },
};
