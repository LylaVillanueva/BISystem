export const peso = (value) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

export const manilaToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

export const manilaMonth = () => manilaToday().slice(0, 7);
export const manilaYear = () => manilaToday().slice(0, 4);

export function dateRangeFromFilter(mode, day, month, year) {
  if (mode === "all") return null;

  let start;
  let end;

  if (mode === "day") {
    start = new Date(`${day || manilaToday()}T00:00:00+08:00`);
    end = new Date(start);
    end.setDate(end.getDate() + 1);
  }

  if (mode === "month") {
    const safeMonth = month || manilaMonth();
    const [yyyy, mm] = safeMonth.split("-").map(Number);
    start = new Date(Date.UTC(yyyy, mm - 1, 1) - 8 * 60 * 60 * 1000);
    end = new Date(Date.UTC(yyyy, mm, 1) - 8 * 60 * 60 * 1000);
  }

  if (mode === "year") {
    const yyyy = Number(year || manilaYear());
    start = new Date(Date.UTC(yyyy, 0, 1) - 8 * 60 * 60 * 1000);
    end = new Date(Date.UTC(yyyy + 1, 0, 1) - 8 * 60 * 60 * 1000);
  }

  return start && end
    ? { start: start.toISOString(), end: end.toISOString() }
    : null;
}

export function filterLabel(mode, day, month, year) {
  if (mode === "all") return "All dates";
  if (mode === "day") return day || manilaToday();
  if (mode === "month") return month || manilaMonth();
  if (mode === "year") return year || manilaYear();
  return "";
}

export function fmtDate(value) {
  return value
    ? new Intl.DateTimeFormat("en-PH", {
        timeZone: "Asia/Manila",
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))
    : "-";
}

export function fmtDateOnly(value) {
  return value
    ? new Intl.DateTimeFormat("en-PH", {
        timeZone: "Asia/Manila",
        year: "numeric",
        month: "short",
        day: "numeric",
      }).format(new Date(value))
    : "-";
}

export function currentEmployee() {
  try {
    return JSON.parse(localStorage.getItem("currentEmployee") || "null");
  } catch {
    return null;
  }
}

export function saveEmployee(employee) {
  localStorage.setItem("currentEmployee", JSON.stringify(employee));
}

export function logoutEmployee() {
  localStorage.removeItem("currentEmployee");
}

export function getBusinessSettings() {
  try {
    return (
      JSON.parse(localStorage.getItem("businessSettings") || "null") || {
        businessName: "Jollibee EDSA Kamias",
        currency: "Philippine Peso (₱)",
      }
    );
  } catch {
    return {
      businessName: "Jollibee EDSA Kamias",
      currency: "Philippine Peso (₱)",
    };
  }
}

export function saveBusinessSettings(settings) {
  localStorage.setItem("businessSettings", JSON.stringify(settings));
}

const escapeCSV = (value) => {
  if (value === null || value === undefined) return "";
  const text = String(value).replace(/"/g, '""');
  return /[",\n]/.test(text) ? `"${text}"` : text;
};

const escapeHTML = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadCSV(rows = [], filename = "report.csv") {
  const headers = rows[0] ? Object.keys(rows[0]) : [];
  const csv = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) => headers.map((key) => escapeCSV(row[key])).join(",")),
  ].join("\n");
  downloadBlob(csv, filename, "text/csv;charset=utf-8;");
}

export function downloadDOC(
  rows = [],
  title = "Report",
  filename = "report.doc",
) {
  const headers = rows[0] ? Object.keys(rows[0]) : [];
  const table = `<table border="1" cellspacing="0" cellpadding="6"><thead><tr>${headers.map((key) => `<th>${escapeHTML(key)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${headers.map((key) => `<td>${escapeHTML(row[key])}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  downloadBlob(
    `<html><head><meta charset="utf-8"><title>${escapeHTML(title)}</title></head><body><h1>${escapeHTML(title)}</h1>${table}</body></html>`,
    filename,
    "application/msword;charset=utf-8;",
  );
}

export function printPDF(rows = [], title = "Report") {
  const headers = rows[0] ? Object.keys(rows[0]) : [];
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`
    <html>
      <head>
        <title>${escapeHTML(title)}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #222; }
          h1 { margin-bottom: 16px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #ddd; padding: 8px; font-size: 12px; text-align: left; }
          th { background: #f3f3f3; }
        </style>
      </head>
      <body>
        <h1>${escapeHTML(title)}</h1>
        <table>
          <thead><tr>${headers.map((key) => `<th>${escapeHTML(key)}</th>`).join("")}</tr></thead>
          <tbody>${rows.map((row) => `<tr>${headers.map((key) => `<td>${escapeHTML(row[key])}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
        <script>window.onload = () => window.print();</script>
      </body>
    </html>
  `);
  win.document.close();
}

export const S = {
  page: { padding: 24, color: "#242424" },
  titleRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    marginBottom: 18,
    flexWrap: "wrap",
  },
  title: { fontSize: 30, fontWeight: 900, letterSpacing: 1.5, margin: 0 },
  sub: { color: "#7a7a7a", marginTop: 6, marginBottom: 0 },
  cardGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))",
    gap: 14,
    marginBottom: 18,
  },
  card: {
    background: "#fff",
    border: "1.5px solid #e4e0dc",
    borderRadius: 16,
    padding: 18,
    boxShadow: "0 2px 10px rgba(0,0,0,.035)",
  },
  controls: {
    display: "flex",
    gap: 10,
    flexWrap: "wrap",
    alignItems: "center",
    marginBottom: 14,
  },
  input: {
    padding: "11px 13px",
    border: "1.5px solid #ddd8d2",
    borderRadius: 10,
    minHeight: 42,
    background: "#fff",
    fontSize: 14,
    boxSizing: "border-box",
  },
  select: {
    padding: "11px 13px",
    border: "1.5px solid #ddd8d2",
    borderRadius: 10,
    minHeight: 42,
    background: "#fff",
    fontSize: 14,
    boxSizing: "border-box",
  },
  btn: {
    border: 0,
    borderRadius: 10,
    padding: "11px 15px",
    fontWeight: 800,
    cursor: "pointer",
    background: "#171717",
    color: "#fff",
  },
  redBtn: {
    border: 0,
    borderRadius: 10,
    padding: "11px 15px",
    fontWeight: 800,
    cursor: "pointer",
    background: "#d71920",
    color: "#fff",
  },
  ghost: {
    border: "1.5px solid #ddd8d2",
    borderRadius: 10,
    padding: "10px 14px",
    fontWeight: 800,
    cursor: "pointer",
    background: "#fff",
    color: "#222",
  },
  danger: {
    border: "1.5px solid #ffd0d0",
    borderRadius: 10,
    padding: "10px 14px",
    fontWeight: 800,
    cursor: "pointer",
    background: "#fff4f4",
    color: "#b00020",
  },
  wrap: {
    overflowX: "auto",
    background: "#fff",
    border: "1.5px solid #e4e0dc",
    borderRadius: 16,
  },
  table: { width: "100%", borderCollapse: "collapse", minWidth: 760 },
  th: {
    textAlign: "left",
    padding: 13,
    borderBottom: "1px solid #e8e8e8",
    color: "#777",
    fontWeight: 900,
    whiteSpace: "nowrap",
    letterSpacing: 0.5,
  },
  td: { padding: 13, borderBottom: "1px solid #f0f0f0", verticalAlign: "top" },
  error: {
    color: "#b00020",
    background: "#fff1f1",
    border: "1px solid #ffd0d0",
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  ok: {
    color: "#106b21",
    background: "#f0fff3",
    border: "1px solid #c8f2d0",
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  badge: {
    borderRadius: 999,
    padding: "4px 10px",
    fontWeight: 900,
    fontSize: 12,
    display: "inline-block",
  },
};
