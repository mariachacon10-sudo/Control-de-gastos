// Control de gasto - app.js
// Modelo de gasto: { id, desc, amount, date }

const form = document.getElementById('expense-form');
const descInput = document.getElementById('desc');
const amountInput = document.getElementById('amount');
const dateInput = document.getElementById('date');
const categoryInput = document.getElementById('category');
const listEl = document.getElementById('expenses-list');
const totalEl = document.getElementById('total');
const countEl = document.getElementById('count');
const filterInput = document.getElementById('filter');
const sortSelect = document.getElementById('sort');
const clearAllBtn = document.getElementById('clear-all');
const exportJsonBtn = document.getElementById('export-json');
const exportCsvBtn = document.getElementById('export-csv');
const importFileInput = document.getElementById('import-file');
const addRandomBtn = document.getElementById('add-random');
const sideTotalEl = document.getElementById('side-total');
const sideMonthEl = document.getElementById('side-month');
const budgetInput = document.getElementById('budget-input');
const setBudgetBtn = document.getElementById('set-budget');
const clearBudgetBtn = document.getElementById('clear-budget');
const sideBudgetEl = document.getElementById('side-budget');
const remainingEl = document.getElementById('remaining');
const budgetFillEl = document.getElementById('budget-fill');

let monthlyBudget = 0;

let expenses = [];
let editId = null;

// Utilidades
const formatCurrency = (v) => Number(v).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);

// Persistencia
function load() {
  try {
    const raw = localStorage.getItem('expenses');
    expenses = raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('No se pudo leer localStorage', e);
    expenses = [];
  }
}

function save() {
  localStorage.setItem('expenses', JSON.stringify(expenses));
}

// Export / Import
function exportJSON() {
  const blob = new Blob([JSON.stringify(expenses, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `expenses-${new Date().toISOString().slice(0,10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function toCSV(arr) {
  const headers = ['id','desc','amount','date'];
  const rows = arr.map(r => [r.id, `"${r.desc.replace(/"/g,'""')}"`, r.amount, r.date]);
  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

function exportCSV() {
  const csv = toCSV(expenses);
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `expenses-${new Date().toISOString().slice(0,10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function importJSONFile(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!Array.isArray(data)) throw new Error('Formato no válido');
      // Normalize and merge (avoid duplicate ids)
      const existingIds = new Set(expenses.map(x => x.id));
      const toAdd = data.map(d => ({
        id: d.id || uid(),
        desc: (d.desc || '').toString(),
        amount: Number(d.amount) || 0,
        date: d.date || new Date().toISOString().slice(0,10)
      })).filter(x => !existingIds.has(x.id));
      if (toAdd.length === 0) { alert('No hay elementos nuevos para importar.'); return; }
      expenses = expenses.concat(toAdd);
      save();
      render();
      alert(`Importados ${toAdd.length} gastos`);
    } catch (err) {
      alert('Error al importar: ' + err.message);
    }
  };
  reader.readAsText(file);
}

// Render
function render() {
  const filter = filterInput.value.trim().toLowerCase();
  const sort = sortSelect.value;

  let items = expenses.slice();

  if (filter) {
    items = items.filter(it => it.desc.toLowerCase().includes(filter));
  }

  if (sort === 'newest') items.sort((a,b) => new Date(b.date) - new Date(a.date));
  if (sort === 'oldest') items.sort((a,b) => new Date(a.date) - new Date(b.date));
  if (sort === 'asc') items.sort((a,b) => a.amount - b.amount);
  if (sort === 'desc') items.sort((a,b) => b.amount - a.amount);

  listEl.innerHTML = '';

  items.forEach(item => {
    const li = document.createElement('li');
    li.className = 'expense-item';

    const meta = document.createElement('div');
    meta.className = 'meta';
    const d = document.createElement('div');
    d.className = 'desc';
    d.textContent = item.desc;
    const date = document.createElement('div');
    date.className = 'date';
    date.textContent = new Date(item.date).toLocaleDateString('es-ES');
    meta.appendChild(d);
    meta.appendChild(date);

    const right = document.createElement('div');
    right.style.display = 'flex';
    right.style.alignItems = 'center';
    right.style.gap = '10px';

    const amount = document.createElement('div');
    amount.className = 'amount';
    amount.textContent = formatCurrency(item.amount);

    const del = document.createElement('button');
    del.className = 'btn';
    del.textContent = 'Eliminar';
    del.addEventListener('click', () => {
      expenses = expenses.filter(e => e.id !== item.id);
      save();
      render();
    });

    const edit = document.createElement('button');
    edit.className = 'btn';
    edit.textContent = 'Editar';
    edit.addEventListener('click', () => {
      // Poner datos en el formulario en modo edición
      descInput.value = item.desc;
      amountInput.value = item.amount;
      dateInput.value = item.date;
      editId = item.id;
      // Cambiar botón submit a actualizar
      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.textContent = 'Actualizar';
    });

    right.appendChild(amount);
  right.appendChild(edit);
  right.appendChild(del);

    li.appendChild(meta);
    li.appendChild(right);

    listEl.appendChild(li);
  });

  const total = items.reduce((s, it) => s + Number(it.amount), 0);
  totalEl.textContent = formatCurrency(total);
  countEl.textContent = items.length;

  // actualizar panel lateral si existe
  if (sideTotalEl) sideTotalEl.textContent = formatCurrency(total);
  if (sideMonthEl) sideMonthEl.textContent = items.filter(it => new Date(it.date).getMonth() === new Date().getMonth()).length;

  // actualizar gráficas
  renderPieChart(items);
  renderBarChart(items);
  if (sideBudgetEl) sideBudgetEl.textContent = monthlyBudget ? formatCurrency(monthlyBudget) : '—';
  if (remainingEl) remainingEl.textContent = monthlyBudget ? formatCurrency(Math.max(monthlyBudget - total, 0)) : '—';
  if (budgetFillEl) {
    if (!monthlyBudget) { budgetFillEl.style.width = '0%'; budgetFillEl.classList.remove('over'); }
    else {
      const pct = Math.min(100, Math.round((total / monthlyBudget) * 100));
      budgetFillEl.style.width = pct + '%';
      budgetFillEl.classList.toggle('over', total > monthlyBudget);
    }
  }
}

// Eventos
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const desc = descInput.value.trim();
  const amount = parseFloat(amountInput.value);
  const date = dateInput.value;
  const category = categoryInput ? categoryInput.value.trim() : '';
  if (!desc || isNaN(amount) || !date) return;
  if (editId) {
    // actualizar
    expenses = expenses.map(ex => ex.id === editId ? { ...ex, desc, amount, date, category } : ex);
    editId = null;
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.textContent = 'Agregar';
  } else {
    const expense = { id: uid(), desc, amount, date, category };
    expenses.push(expense);
  }
  save();
  render();
  form.reset();
});

filterInput.addEventListener('input', render);
sortSelect.addEventListener('change', render);
clearAllBtn.addEventListener('click', () => {
  if (!confirm('¿Borrar todos los gastos?')) return;
  expenses = [];
  save();
  render();
});

exportJsonBtn.addEventListener('click', exportJSON);
exportCsvBtn.addEventListener('click', exportCSV);
importFileInput.addEventListener('change', (e) => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  if (!confirm('Importar gastos desde archivo JSON? Los datos se mezclarán con los existentes.')) return;
  // Detectar por tipo o extensión
  if (f.type === 'application/json' || f.name.toLowerCase().endsWith('.json')) {
    importJSONFile(f);
  } else if (f.type === 'text/csv' || f.name.toLowerCase().endsWith('.csv')) {
    importCSVFile(f);
  } else {
    // intentar parsear como JSON por defecto
    importJSONFile(f);
  }
  importFileInput.value = '';
});

if (addRandomBtn) {
  addRandomBtn.addEventListener('click', () => {
    const examples = [
      ['Café', 2.5], ['Taxi', 8.9], ['Supermercado', 45.2], ['Cine', 7.5]
    ];
    const pick = examples[Math.floor(Math.random()*examples.length)];
    const expense = { id: uid(), desc: pick[0], amount: pick[1], date: new Date().toISOString().slice(0,10) };
    expenses.push(expense);
    save();
    render();
  });
}

// Presupuesto: persistencia y events
function loadBudget() {
  try {
    const raw = localStorage.getItem('monthlyBudget');
    monthlyBudget = raw ? Number(raw) : 0;
  } catch (e) { monthlyBudget = 0; }
}

function saveBudget(v) { localStorage.setItem('monthlyBudget', String(v)); monthlyBudget = v; }

if (setBudgetBtn) {
  setBudgetBtn.addEventListener('click', () => {
    const v = parseFloat(budgetInput.value);
    if (isNaN(v) || v <= 0) { alert('Introduce un presupuesto válido mayor que 0'); return; }
    saveBudget(v);
    render();
    refreshBudgetButton();
    alert('Presupuesto establecido');
  });
}

if (clearBudgetBtn) {
  clearBudgetBtn.addEventListener('click', () => {
    if (!confirm('¿Borrar presupuesto mensual?')) return;
    saveBudget(0);
    budgetInput.value = '';
    refreshBudgetButton();
    render();
  });
}

function refreshBudgetButton(){
  if (!setBudgetBtn) return;
  if (monthlyBudget && monthlyBudget > 0) { setBudgetBtn.textContent = 'Actualizar'; setBudgetBtn.classList.add('update'); }
  else { setBudgetBtn.textContent = 'Set'; setBudgetBtn.classList.remove('update'); }
}

// llamar a refreshBudgetButton en puntos clave
if (setBudgetBtn) refreshBudgetButton();

// --- Gráficas SVG simples ---
function renderPieChart(items) {
  const svg = document.getElementById('pie-svg');
  const legend = document.getElementById('pie-legend');
  if (!svg) return;
  // Agrupar por categoría
  const groups = {};
  items.forEach(it => { const c = it.category || 'Sin categoría'; groups[c] = (groups[c]||0) + Number(it.amount); });
  const entries = Object.entries(groups).filter(([k,v]) => v>0);
  svg.innerHTML = '';
  legend && (legend.innerHTML = '');
  if (entries.length === 0) return;
  const total = entries.reduce((s, e) => s + e[1], 0);
  const cx = 110, cy = 110, r = 90;
  let startAngle = -Math.PI/2;
  const colors = ['#2b4770','#5b6b78','#a67c52','#97a6b2','#c4b29a','#4b5563'];
  entries.forEach(([k,v], i) => {
    const frac = v/total;
    const endAngle = startAngle + frac * Math.PI*2;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const large = (endAngle - startAngle) > Math.PI ? 1 : 0;
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
    path.setAttribute('d', d);
    path.setAttribute('fill', colors[i % colors.length]);
    svg.appendChild(path);
    // leyenda
    if (legend) {
      const item = document.createElement('div');
      item.style.display = 'flex'; item.style.alignItems = 'center'; item.style.gap='8px'; item.style.marginBottom='6px';
      const sw = document.createElement('span'); sw.style.width='12px'; sw.style.height='12px'; sw.style.display='inline-block'; sw.style.background=colors[i%colors.length]; sw.style.borderRadius='2px';
      const label = document.createElement('span'); label.textContent = `${k} (${((v/total)*100).toFixed(0)}%)`;
      item.appendChild(sw); item.appendChild(label);
      legend.appendChild(item);
    }
    startAngle = endAngle;
  });
}

function renderBarChart(items) {
  const svg = document.getElementById('bar-svg');
  if (!svg) return;
  svg.innerHTML = '';
  // calcular últimos 6 meses
  const now = new Date();
  const months = [];
  for (let i=5;i>=0;i--) {
    const d = new Date(now.getFullYear(), now.getMonth()-i, 1);
    months.push({ key: `${d.getFullYear()}-${d.getMonth()+1}`, label: d.toLocaleString('es-ES',{month:'short'}) , total:0 });
  }
  items.forEach(it => {
    const d = new Date(it.date);
    const key = `${d.getFullYear()}-${d.getMonth()+1}`;
    const m = months.find(x=>x.key===key);
    if (m) m.total += Number(it.amount);
  });
  const max = Math.max(...months.map(m=>m.total), 1);
  const w = 360, h = 200; const padding = 30;
  const barW = (w - padding*2) / months.length - 12;
  months.forEach((m,i)=>{
    const x = padding + i * (barW + 12);
    const barH = (m.total / max) * (h - padding*2);
    const y = h - padding - barH;
    const rect = document.createElementNS('http://www.w3.org/2000/svg','rect');
    rect.setAttribute('x', x); rect.setAttribute('y', y); rect.setAttribute('width', barW); rect.setAttribute('height', barH);
    rect.setAttribute('fill', '#2b4770');
    svg.appendChild(rect);
    // label
    const tx = document.createElementNS('http://www.w3.org/2000/svg','text');
    tx.setAttribute('x', x + barW/2); tx.setAttribute('y', h - 8); tx.setAttribute('text-anchor','middle'); tx.setAttribute('fill','#213445'); tx.setAttribute('font-size','11');
    tx.textContent = m.label;
    svg.appendChild(tx);
  });
}

// CSV import
function parseCSV(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim() !== '');
  if (lines.length === 0) return [];
  const headers = lines[0].split(/,|;/).map(h => h.trim().replace(/^\"|\"$/g, ''));
  const rows = lines.slice(1).map(line => {
    // Split respecting quotes
    const values = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQuotes = !inQuotes; continue; }
      if ((ch === ',' || ch === ';') && !inQuotes) { values.push(cur); cur = ''; continue; }
      cur += ch;
    }
    values.push(cur);
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = values[idx] !== undefined ? values[idx].replace(/^\s+|\s+$/g, '') : ''; });
    return obj;
  });
  return rows;
}

function importCSVFile(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = parseCSV(e.target.result);
      if (!Array.isArray(data)) throw new Error('CSV vacío o formato inválido');
      const existingIds = new Set(expenses.map(x => x.id));
      const toAdd = data.map(d => ({
        id: d.id || uid(),
        desc: (d.desc || d.descripcion || d.description || '').toString(),
        amount: Number((d.amount || d.monto || d.valor) || 0),
        date: (d.date || d.fecha || new Date().toISOString().slice(0,10)).slice(0,10),
        category: (d.category || d.categoria || d.cat || '').toString()
      })).filter(x => !existingIds.has(x.id));
      if (toAdd.length === 0) { alert('No hay elementos nuevos para importar desde CSV.'); return; }
      expenses = expenses.concat(toAdd);
      save();
      render();
      alert(`Importados ${toAdd.length} gastos desde CSV`);
    } catch (err) {
      alert('Error al importar CSV: ' + err.message);
    }
  };
  reader.readAsText(file);
}

// Init
(function init(){
  load();
  loadBudget();
  render();
  if (budgetInput && monthlyBudget) budgetInput.value = monthlyBudget;
})();
// theme functionality removed
