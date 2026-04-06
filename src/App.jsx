import { useState, useEffect, useRef } from "react";

const CATEGORIES = [
  { id: "food", label: "Comida", icon: "🍔", color: "#FF6B6B" },
  { id: "transport", label: "Transporte", icon: "🚗", color: "#4ECDC4" },
  { id: "entertainment", label: "Ocio", icon: "🎬", color: "#FFE66D" },
  { id: "health", label: "Salud", icon: "💊", color: "#A8E6CF" },
  { id: "shopping", label: "Compras", icon: "🛍️", color: "#FF8B94" },
  { id: "home", label: "Hogar", icon: "🏠", color: "#B5D5C5" },
  { id: "education", label: "Educación", icon: "📚", color: "#C3ACD0" },
  { id: "other", label: "Otros", icon: "💡", color: "#D4D4D4" },
];

const MONTHS = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];

const formatCurrency = (n) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n);

const today = new Date();

function useStorage(key, init) {
  const [state, setState] = useState(() => {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : init; } catch { return init; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(state)); } catch {} }, [key, state]);
  return [state, setState];
}

export default function App() {
  const [expenses, setExpenses] = useStorage("gasto_expenses", []);
  const [budget, setBudget] = useStorage("gasto_budget", 15000);
  const [view, setView] = useState("home"); // home | add | stats | settings
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth());
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState("");
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState({ amount: "", category: "food", note: "", date: today.toISOString().split("T")[0] });
  const [addError, setAddError] = useState("");
  const [toast, setToast] = useState(null);
  const amountRef = useRef();

  const monthExpenses = expenses.filter(e => {
    const d = new Date(e.date + "T12:00:00");
    return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
  });

  const total = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const remaining = budget - total;
  const pct = Math.min((total / budget) * 100, 100);

  const byCategory = CATEGORIES.map(c => ({
    ...c,
    total: monthExpenses.filter(e => e.category === c.id).reduce((s, e) => s + e.amount, 0),
  })).filter(c => c.total > 0).sort((a, b) => b.total - a.total);

  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2200);
  }

  function addExpense() {
    const amt = parseFloat(form.amount);
    if (!form.amount || isNaN(amt) || amt <= 0) { setAddError("Ingresa un monto válido"); return; }
    if (!form.date) { setAddError("Selecciona una fecha"); return; }
    const expense = { id: Date.now(), amount: amt, category: form.category, note: form.note.trim(), date: form.date };
    setExpenses(prev => [expense, ...prev]);
    setForm({ amount: "", category: "food", note: "", date: today.toISOString().split("T")[0] });
    setAddError("");
    setView("home");
    showToast("Gasto agregado ✓");
  }

  function deleteExpense(id) {
    setExpenses(prev => prev.filter(e => e.id !== id));
    setDeleteId(null);
    showToast("Eliminado", "error");
  }

  const getCat = (id) => CATEGORIES.find(c => c.id === id) || CATEGORIES[7];

  const prevMonth = () => {
    if (selectedMonth === 0) { setSelectedMonth(11); setSelectedYear(y => y - 1); }
    else setSelectedMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (selectedMonth === 11) { setSelectedMonth(0); setSelectedYear(y => y + 1); }
    else setSelectedMonth(m => m + 1);
  };

  const sortedRecent = [...monthExpenses].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 30);

  return (
    <div style={S.root}>
      <style>{CSS}</style>

      {/* Toast */}
      {toast && (
        <div style={{ ...S.toast, background: toast.type === "error" ? "#FF6B6B" : "#34C759" }}>
          {toast.msg}
        </div>
      )}

      {/* Delete confirm modal */}
      {deleteId && (
        <div style={S.overlay} onClick={() => setDeleteId(null)}>
          <div style={S.modal} onClick={e => e.stopPropagation()}>
            <div style={S.modalIcon}>🗑️</div>
            <div style={S.modalTitle}>¿Eliminar gasto?</div>
            <div style={S.modalSub}>Esta acción no se puede deshacer.</div>
            <div style={S.modalBtns}>
              <button style={S.btnCancel} onClick={() => setDeleteId(null)}>Cancelar</button>
              <button style={S.btnDelete} onClick={() => deleteExpense(deleteId)}>Eliminar</button>
            </div>
          </div>
        </div>
      )}

      {/* ── HOME ── */}
      {view === "home" && (
        <div style={S.screen}>
          <div style={S.headerBar}>
            <div>
              <div style={S.greeting}>Mis Gastos</div>
              <div style={S.subGreeting}>{MONTHS[selectedMonth]} {selectedYear}</div>
            </div>
            <button style={S.iconBtn} onClick={() => setView("settings")}>⚙️</button>
          </div>

          {/* Month nav */}
          <div style={S.monthNav}>
            <button style={S.navBtn} onClick={prevMonth}>‹</button>
            <span style={S.monthLabel}>{MONTHS[selectedMonth]} {selectedYear}</span>
            <button style={S.navBtn} onClick={nextMonth}>›</button>
          </div>

          {/* Budget card */}
          <div style={S.budgetCard}>
            <div style={S.budgetRow}>
              <div>
                <div style={S.budgetLabel}>Gastado</div>
                <div style={S.budgetAmount}>{formatCurrency(total)}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={S.budgetLabel}>Presupuesto</div>
                <div style={{ ...S.budgetAmount, opacity: 0.7 }}>{formatCurrency(budget)}</div>
              </div>
            </div>
            <div style={S.progressBg}>
              <div style={{ ...S.progressFill, width: `${pct}%`, background: pct > 90 ? "#FF6B6B" : pct > 70 ? "#FFD60A" : "#34C759" }} />
            </div>
            <div style={S.remainingRow}>
              <span style={{ color: remaining < 0 ? "#FF6B6B" : "#34C759", fontWeight: 600 }}>
                {remaining < 0 ? `Excedido ${formatCurrency(Math.abs(remaining))}` : `Disponible ${formatCurrency(remaining)}`}
              </span>
              <span style={S.pctText}>{pct.toFixed(0)}%</span>
            </div>
          </div>

          {/* Stats chips */}
          <div style={S.statsRow}>
            <button style={S.statChip} onClick={() => setView("stats")}>
              <span style={S.chipIcon}>📊</span>
              <span>Por categoría</span>
            </button>
            <div style={S.statChip}>
              <span style={S.chipIcon}>🧾</span>
              <span>{monthExpenses.length} gastos</span>
            </div>
          </div>

          {/* Expense list */}
          <div style={S.listSection}>
            <div style={S.listTitle}>Recientes</div>
            {sortedRecent.length === 0 && (
              <div style={S.empty}>No hay gastos este mes 🎉</div>
            )}
            {sortedRecent.map(e => {
              const cat = getCat(e.category);
              return (
                <div key={e.id} style={S.expenseRow} className="expense-row" onClick={() => setDeleteId(e.id)}>
                  <div style={{ ...S.catDot, background: cat.color }}>{cat.icon}</div>
                  <div style={S.expenseInfo}>
                    <div style={S.expenseCat}>{cat.label}</div>
                    <div style={S.expenseNote}>{e.note || e.date}</div>
                  </div>
                  <div style={S.expenseAmt}>-{formatCurrency(e.amount)}</div>
                </div>
              );
            })}
          </div>

          {/* FAB */}
          <button style={S.fab} onClick={() => { setView("add"); setTimeout(() => amountRef.current?.focus(), 100); }}>
            +
          </button>
        </div>
      )}

      {/* ── ADD ── */}
      {view === "add" && (
        <div style={S.screen}>
          <div style={S.headerBar}>
            <button style={S.backBtn} onClick={() => { setView("home"); setAddError(""); }}>‹ Volver</button>
            <div style={S.headerTitle}>Nuevo Gasto</div>
            <div style={{ width: 60 }} />
          </div>

          <div style={S.addCard}>
            <div style={S.addLabel}>Monto</div>
            <div style={S.amountRow}>
              <span style={S.currSign}>$</span>
              <input
                ref={amountRef}
                style={S.amountInput}
                type="number"
                inputMode="decimal"
                placeholder="0.00"
                value={form.amount}
                onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
              />
            </div>
            {addError && <div style={S.errorMsg}>{addError}</div>}

            <div style={S.addLabel}>Categoría</div>
            <div style={S.catGrid}>
              {CATEGORIES.map(c => (
                <button
                  key={c.id}
                  style={{ ...S.catBtn, background: form.category === c.id ? c.color : "#2C2C2E", border: form.category === c.id ? `2px solid ${c.color}` : "2px solid transparent" }}
                  onClick={() => setForm(f => ({ ...f, category: c.id }))}
                >
                  <span style={S.catBtnIcon}>{c.icon}</span>
                  <span style={S.catBtnLabel}>{c.label}</span>
                </button>
              ))}
            </div>

            <div style={S.addLabel}>Nota (opcional)</div>
            <input
              style={S.noteInput}
              placeholder="¿En qué gastaste?"
              value={form.note}
              onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
            />

            <div style={S.addLabel}>Fecha</div>
            <input
              style={S.noteInput}
              type="date"
              value={form.date}
              onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
            />

            <button style={S.addBtn} onClick={addExpense}>Agregar Gasto</button>
          </div>
        </div>
      )}

      {/* ── STATS ── */}
      {view === "stats" && (
        <div style={S.screen}>
          <div style={S.headerBar}>
            <button style={S.backBtn} onClick={() => setView("home")}>‹ Volver</button>
            <div style={S.headerTitle}>Estadísticas</div>
            <div style={{ width: 60 }} />
          </div>

          <div style={S.statsCard}>
            <div style={S.statsHeader}>{MONTHS[selectedMonth]} {selectedYear}</div>
            <div style={S.statsTotalRow}>
              <span style={S.statsTotalLabel}>Total gastado</span>
              <span style={S.statsTotalAmt}>{formatCurrency(total)}</span>
            </div>

            {byCategory.length === 0 && <div style={S.empty}>Sin datos este mes</div>}
            {byCategory.map(c => {
              const barPct = total > 0 ? (c.total / total) * 100 : 0;
              return (
                <div key={c.id} style={S.statRow}>
                  <div style={S.statRowTop}>
                    <div style={S.statRowLeft}>
                      <span style={S.statIcon}>{c.icon}</span>
                      <span style={S.statCatName}>{c.label}</span>
                    </div>
                    <div style={S.statRowRight}>
                      <span style={S.statAmt}>{formatCurrency(c.total)}</span>
                      <span style={S.statPct}>{barPct.toFixed(0)}%</span>
                    </div>
                  </div>
                  <div style={S.statBarBg}>
                    <div style={{ ...S.statBarFill, width: `${barPct}%`, background: c.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── SETTINGS ── */}
      {view === "settings" && (
        <div style={S.screen}>
          <div style={S.headerBar}>
            <button style={S.backBtn} onClick={() => setView("home")}>‹ Volver</button>
            <div style={S.headerTitle}>Ajustes</div>
            <div style={{ width: 60 }} />
          </div>

          <div style={S.settingsCard}>
            <div style={S.settingsTitle}>Presupuesto mensual</div>
            <div style={S.settingsAmt}>{formatCurrency(budget)}</div>
            {editingBudget ? (
              <div style={S.budgetEditRow}>
                <input
                  style={S.budgetEditInput}
                  type="number"
                  inputMode="numeric"
                  placeholder="Nuevo presupuesto"
                  value={budgetInput}
                  onChange={e => setBudgetInput(e.target.value)}
                  autoFocus
                />
                <button style={S.saveBtn} onClick={() => {
                  const v = parseFloat(budgetInput);
                  if (v > 0) { setBudget(v); setEditingBudget(false); setBudgetInput(""); showToast("Presupuesto actualizado ✓"); }
                }}>Guardar</button>
              </div>
            ) : (
              <button style={S.editBudgetBtn} onClick={() => { setEditingBudget(true); setBudgetInput(String(budget)); }}>
                ✏️ Cambiar presupuesto
              </button>
            )}
          </div>

          <div style={S.settingsCard}>
            <div style={S.settingsTitle}>Datos</div>
            <div style={S.infoRow}><span>Total de gastos</span><span style={S.infoVal}>{expenses.length}</span></div>
            <div style={S.infoRow}><span>Este mes</span><span style={S.infoVal}>{monthExpenses.length}</span></div>
            <button style={S.dangerBtn} onClick={() => {
              if (window.confirm("¿Borrar TODOS los gastos? No hay vuelta atrás.")) {
                setExpenses([]); showToast("Datos eliminados", "error");
              }
            }}>🗑️ Borrar todos los gastos</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── STYLES ────────────────────────────────────────────────────
const S = {
  root: { background: "#000", minHeight: "100vh", maxWidth: 430, margin: "0 auto", fontFamily: "'SF Pro Display', -apple-system, sans-serif", color: "#fff", position: "relative", overflowX: "hidden" },
  screen: { paddingBottom: 100, minHeight: "100vh" },
  toast: { position: "fixed", top: 56, left: "50%", transform: "translateX(-50%)", padding: "10px 22px", borderRadius: 20, fontSize: 14, fontWeight: 600, zIndex: 999, color: "#fff", boxShadow: "0 4px 20px rgba(0,0,0,.4)", transition: "all .2s" },

  headerBar: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "56px 20px 12px", background: "linear-gradient(180deg,#1C1C1E 0%, #000 100%)" },
  greeting: { fontSize: 28, fontWeight: 700, letterSpacing: -0.5 },
  subGreeting: { fontSize: 14, color: "#8E8E93", marginTop: 2 },
  iconBtn: { background: "none", border: "none", fontSize: 22, cursor: "pointer", padding: 6 },
  headerTitle: { fontSize: 17, fontWeight: 600, flex: 1, textAlign: "center" },
  backBtn: { background: "none", border: "none", color: "#0A84FF", fontSize: 17, cursor: "pointer", padding: "4px 0", width: 60 },

  monthNav: { display: "flex", alignItems: "center", justifyContent: "center", gap: 20, padding: "8px 0 4px" },
  navBtn: { background: "#2C2C2E", border: "none", color: "#fff", fontSize: 22, width: 36, height: 36, borderRadius: 18, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" },
  monthLabel: { fontSize: 16, fontWeight: 600, minWidth: 120, textAlign: "center" },

  budgetCard: { margin: "12px 16px", background: "#1C1C1E", borderRadius: 20, padding: "20px 20px 16px" },
  budgetRow: { display: "flex", justifyContent: "space-between", marginBottom: 16 },
  budgetLabel: { fontSize: 12, color: "#8E8E93", marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.5 },
  budgetAmount: { fontSize: 26, fontWeight: 700, letterSpacing: -0.5 },
  progressBg: { height: 8, background: "#3A3A3C", borderRadius: 4, overflow: "hidden", marginBottom: 10 },
  progressFill: { height: "100%", borderRadius: 4, transition: "width .5s ease" },
  remainingRow: { display: "flex", justifyContent: "space-between", fontSize: 13 },
  pctText: { color: "#8E8E93" },

  statsRow: { display: "flex", gap: 10, padding: "8px 16px" },
  statChip: { flex: 1, background: "#1C1C1E", border: "none", color: "#fff", borderRadius: 14, padding: "12px 14px", fontSize: 13, display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontFamily: "inherit" },
  chipIcon: { fontSize: 16 },

  listSection: { padding: "8px 16px 0" },
  listTitle: { fontSize: 20, fontWeight: 700, marginBottom: 10 },
  empty: { textAlign: "center", color: "#8E8E93", padding: "32px 0", fontSize: 15 },
  expenseRow: { display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: "1px solid #1C1C1E", cursor: "pointer" },
  catDot: { width: 44, height: 44, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 },
  expenseInfo: { flex: 1 },
  expenseCat: { fontSize: 15, fontWeight: 600 },
  expenseNote: { fontSize: 12, color: "#8E8E93", marginTop: 2 },
  expenseAmt: { fontSize: 16, fontWeight: 700, color: "#FF6B6B" },

  fab: { position: "fixed", bottom: 32, right: "calc(50% - 215px + 16px)", width: 60, height: 60, borderRadius: 30, background: "linear-gradient(135deg,#0A84FF,#5E5CE6)", border: "none", color: "#fff", fontSize: 32, cursor: "pointer", boxShadow: "0 4px 24px rgba(10,132,255,.5)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 300, lineHeight: 1 },

  addCard: { margin: "12px 16px", background: "#1C1C1E", borderRadius: 20, padding: 20 },
  addLabel: { fontSize: 12, color: "#8E8E93", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8, marginTop: 20 },
  amountRow: { display: "flex", alignItems: "center", gap: 8, marginBottom: 4 },
  currSign: { fontSize: 36, fontWeight: 300, color: "#8E8E93" },
  amountInput: { background: "none", border: "none", color: "#fff", fontSize: 48, fontWeight: 700, outline: "none", width: "100%", fontFamily: "inherit" },
  errorMsg: { color: "#FF6B6B", fontSize: 13, marginBottom: 8 },
  catGrid: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 },
  catBtn: { border: "none", borderRadius: 14, padding: "10px 4px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, color: "#fff", fontFamily: "inherit" },
  catBtnIcon: { fontSize: 22 },
  catBtnLabel: { fontSize: 10, fontWeight: 500 },
  noteInput: { background: "#2C2C2E", border: "none", borderRadius: 12, color: "#fff", fontSize: 15, padding: "12px 14px", width: "100%", boxSizing: "border-box", outline: "none", fontFamily: "inherit", marginBottom: 4 },
  addBtn: { marginTop: 24, width: "100%", background: "linear-gradient(135deg,#0A84FF,#5E5CE6)", border: "none", borderRadius: 16, color: "#fff", fontSize: 17, fontWeight: 700, padding: "16px 0", cursor: "pointer", fontFamily: "inherit" },

  statsCard: { margin: "12px 16px", background: "#1C1C1E", borderRadius: 20, padding: 20 },
  statsHeader: { fontSize: 13, color: "#8E8E93", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 12 },
  statsTotalRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, paddingBottom: 16, borderBottom: "1px solid #2C2C2E" },
  statsTotalLabel: { fontSize: 15, color: "#8E8E93" },
  statsTotalAmt: { fontSize: 24, fontWeight: 700 },
  statRow: { marginBottom: 16 },
  statRowTop: { display: "flex", justifyContent: "space-between", marginBottom: 6 },
  statRowLeft: { display: "flex", alignItems: "center", gap: 8 },
  statIcon: { fontSize: 18 },
  statCatName: { fontSize: 14, fontWeight: 500 },
  statRowRight: { display: "flex", gap: 8, alignItems: "center" },
  statAmt: { fontSize: 14, fontWeight: 600 },
  statPct: { fontSize: 12, color: "#8E8E93" },
  statBarBg: { height: 6, background: "#2C2C2E", borderRadius: 3, overflow: "hidden" },
  statBarFill: { height: "100%", borderRadius: 3, transition: "width .4s ease" },

  settingsCard: { margin: "12px 16px", background: "#1C1C1E", borderRadius: 20, padding: 20 },
  settingsTitle: { fontSize: 13, color: "#8E8E93", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 10 },
  settingsAmt: { fontSize: 36, fontWeight: 700, marginBottom: 16 },
  budgetEditRow: { display: "flex", gap: 10 },
  budgetEditInput: { flex: 1, background: "#2C2C2E", border: "none", borderRadius: 12, color: "#fff", fontSize: 17, padding: "12px 14px", outline: "none", fontFamily: "inherit" },
  saveBtn: { background: "#0A84FF", border: "none", borderRadius: 12, color: "#fff", fontSize: 15, fontWeight: 600, padding: "12px 18px", cursor: "pointer", fontFamily: "inherit" },
  editBudgetBtn: { background: "#2C2C2E", border: "none", borderRadius: 12, color: "#0A84FF", fontSize: 15, fontWeight: 600, padding: "12px 18px", cursor: "pointer", fontFamily: "inherit" },
  infoRow: { display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #2C2C2E", fontSize: 15 },
  infoVal: { fontWeight: 600 },
  dangerBtn: { marginTop: 16, background: "rgba(255,59,48,.15)", border: "none", borderRadius: 12, color: "#FF3B30", fontSize: 15, fontWeight: 600, padding: "12px 18px", cursor: "pointer", width: "100%", fontFamily: "inherit" },

  overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", zIndex: 900, display: "flex", alignItems: "flex-end", justifyContent: "center", backdropFilter: "blur(4px)" },
  modal: { background: "#1C1C1E", borderRadius: "20px 20px 0 0", padding: "32px 24px 40px", width: "100%", maxWidth: 430, textAlign: "center" },
  modalIcon: { fontSize: 48, marginBottom: 12 },
  modalTitle: { fontSize: 20, fontWeight: 700, marginBottom: 6 },
  modalSub: { fontSize: 14, color: "#8E8E93", marginBottom: 24 },
  modalBtns: { display: "flex", gap: 12 },
  btnCancel: { flex: 1, background: "#2C2C2E", border: "none", borderRadius: 14, color: "#fff", fontSize: 16, fontWeight: 600, padding: "14px 0", cursor: "pointer", fontFamily: "inherit" },
  btnDelete: { flex: 1, background: "#FF3B30", border: "none", borderRadius: 14, color: "#fff", fontSize: 16, fontWeight: 600, padding: "14px 0", cursor: "pointer", fontFamily: "inherit" },
};

const CSS = `
  * { -webkit-tap-highlight-color: transparent; }
  input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
  input[type=date]::-webkit-calendar-picker-indicator { filter: invert(1); opacity: .4; }
  .expense-row:active { background: #1C1C1E; border-radius: 12px; }
  ::-webkit-scrollbar { display: none; }
`;
