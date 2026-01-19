const STORAGE_KEYS = {
  budget: "budget-data",
  expenses: "expenses-data",
  goals: "goals-data",
};

const DEFAULT_RATE = 8.14;

const dom = {
  budgetEur: document.getElementById("budgetEur"),
  budgetRmb: document.getElementById("budgetRmb"),
  spent: document.getElementById("spent"),
  spentRmb: document.getElementById("spentRmb"),
  remaining: document.getElementById("remaining"),
  remainingRmb: document.getElementById("remainingRmb"),
  rateInfo: document.getElementById("rateInfo"),
  rateMeta: document.getElementById("rateMeta"),
  budgetForm: document.getElementById("budgetForm"),
  budgetInput: document.getElementById("budgetInput"),
  expenseForm: document.getElementById("expenseForm"),
  amountInput: document.getElementById("amountInput"),
  categoryInput: document.getElementById("categoryInput"),
  dateInput: document.getElementById("dateInput"),
  noteInput: document.getElementById("noteInput"),
  expenseList: document.getElementById("expenseList"),
  emptyState: document.getElementById("emptyState"),
  categoryFilter: document.getElementById("categoryFilter"),
  sortSelect: document.getElementById("sortSelect"),
  exportBtn: document.getElementById("exportBtn"),
  resetBtn: document.getElementById("resetBtn"),
  refreshRateBtn: document.getElementById("refreshRateBtn"),
  goalForm: document.getElementById("goalForm"),
  goalNameInput: document.getElementById("goalNameInput"),
  goalAmountInput: document.getElementById("goalAmountInput"),
  goalNoteInput: document.getElementById("goalNoteInput"),
  goalsList: document.getElementById("goalsList"),
  goalsEmpty: document.getElementById("goalsEmpty"),
  goalSelect: document.getElementById("goalSelect"),
  categoryChart: document.getElementById("categoryChart"),
  recentChart: document.getElementById("recentChart"),
};

let state = {
  budgetEur: 0,
  rate: DEFAULT_RATE,
  rateFetchedAt: null,
  expenses: [],
  goals: [],
};

function loadState() {
  try {
    const savedBudget = JSON.parse(localStorage.getItem(STORAGE_KEYS.budget));
    const savedExpenses = JSON.parse(localStorage.getItem(STORAGE_KEYS.expenses));
    const savedGoals = JSON.parse(localStorage.getItem(STORAGE_KEYS.goals));
    if (savedBudget?.budgetEur != null) {
      state.budgetEur = Number(savedBudget.budgetEur) || 0;
      state.rate = Number(savedBudget.rate) || DEFAULT_RATE;
      state.rateFetchedAt = savedBudget.rateFetchedAt || null;
    }
    if (Array.isArray(savedExpenses)) {
      state.expenses = savedExpenses;
    }
    if (Array.isArray(savedGoals)) {
      state.goals = savedGoals;
    }
  } catch (err) {
    console.error("Could not load state", err);
  }
}

function saveBudget() {
  const payload = {
    budgetEur: state.budgetEur,
    rate: state.rate,
    rateFetchedAt: state.rateFetchedAt,
  };
  localStorage.setItem(STORAGE_KEYS.budget, JSON.stringify(payload));
}

function saveExpenses() {
  localStorage.setItem(STORAGE_KEYS.expenses, JSON.stringify(state.expenses));
}

function saveGoals() {
  localStorage.setItem(STORAGE_KEYS.goals, JSON.stringify(state.goals));
}

function formatCurrency(value, currency = "EUR") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value || 0);
}

function formatDate(dateStr) {
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(dateStr));
}

async function fetchRate() {
  dom.rateInfo.textContent = "Loading rate...";
  try {
    const res = await fetch(
      "https://api.exchangerate.host/latest?base=EUR&symbols=CNY"
    );
    const data = await res.json();
    const rate = data?.rates?.CNY;
    if (!rate) throw new Error("No rate");
    state.rate = rate;
    state.rateFetchedAt = new Date().toISOString();
    saveBudget();
    updateBudgetUI();
  } catch (err) {
    console.error("Rate fetch failed", err);
    dom.rateInfo.textContent = `Using last rate: ${state.rate.toFixed(2)}`;
    dom.rateMeta.textContent = "Offline or API error. Using cached/default rate.";
  }
}

function setToday() {
  const today = new Date().toISOString().slice(0, 10);
  dom.dateInput.value = today;
}

function updateBudgetUI() {
  const spentEur = state.expenses.reduce((sum, e) => {
    const amountRmb = e.amountRmb ?? e.amount ?? 0;
    const amountEur = e.amountEur ?? amountRmb / state.rate;
    return sum + Number(amountEur);
  }, 0);
  const remaining = Math.max(state.budgetEur - spentEur, 0);
  dom.budgetEur.textContent = formatCurrency(state.budgetEur, "EUR");
  dom.budgetRmb.textContent = `¥${(state.budgetEur * state.rate).toFixed(2)}`;
  dom.spent.textContent = formatCurrency(spentEur, "EUR");
  dom.spentRmb.textContent = `¥${(spentEur * state.rate).toFixed(2)}`;
  dom.remaining.textContent = formatCurrency(remaining, "EUR");
  dom.remainingRmb.textContent = `¥${(remaining * state.rate).toFixed(2)}`;
  dom.rateInfo.textContent = `1 € = ${state.rate.toFixed(2)} RMB`;
  dom.rateMeta.textContent = state.rateFetchedAt
    ? `Rate fetched: ${formatDate(state.rateFetchedAt)}`
    : "Using default rate";
}

function renderExpenses() {
  const categoryFilter = dom.categoryFilter.value;
  const sort = dom.sortSelect.value;
  let items = [...state.expenses];

  if (categoryFilter !== "all") {
    items = items.filter((e) => e.category === categoryFilter);
  }

  items.sort((a, b) => {
    const aRmb = a.amountRmb ?? a.amount ?? 0;
    const bRmb = b.amountRmb ?? b.amount ?? 0;
    if (sort === "date-desc") return new Date(b.date) - new Date(a.date);
    if (sort === "date-asc") return new Date(a.date) - new Date(b.date);
    if (sort === "amount-desc") return bRmb - aRmb;
    if (sort === "amount-asc") return aRmb - bRmb;
    return 0;
  });

  dom.expenseList.innerHTML = "";

  if (!items.length) {
    dom.emptyState.style.display = "block";
    return;
  }

  dom.emptyState.style.display = "none";

  const fragment = document.createDocumentFragment();

  items.forEach((item) => {
    const amountRmb = item.amountRmb ?? item.amount ?? 0;
    const amountEur = item.amountEur ?? amountRmb / state.rate;

    const li = document.createElement("li");
    li.className = "expense-item";

    const main = document.createElement("div");
    main.className = "expense-main";

    const title = document.createElement("p");
    title.className = "expense-title";
    title.textContent = `¥${amountRmb.toFixed(2)}`;

    const meta = document.createElement("p");
    meta.className = "expense-meta";
    meta.textContent = `${formatDate(item.date)} • ${item.category}`;

    const note = document.createElement("p");
    note.className = "expense-note";
    note.textContent = item.note || "";
    note.style.display = item.note ? "block" : "none";

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = `${formatCurrency(amountEur, "EUR")} (est.)`;

    main.append(title, meta, note, badge);

    const amount = document.createElement("div");
    amount.className = "amount";
    const val = document.createElement("p");
    val.className = "value";
    val.textContent = `¥${amountRmb.toFixed(2)}`;
    const sub = document.createElement("p");
    sub.className = "subvalue";
    sub.textContent = `${formatCurrency(amountEur, "EUR")}`;
    amount.append(val, sub);

    li.append(main, amount);
    fragment.appendChild(li);
  });

  dom.expenseList.appendChild(fragment);
}

function renderGoals() {
  if (!dom.goalsList) return;
  const goals = state.goals || [];

  dom.goalsList.innerHTML = "";

  if (!goals.length) {
    dom.goalsEmpty.style.display = "block";
  } else {
    dom.goalsEmpty.style.display = "none";
  }

  const fragment = document.createDocumentFragment();

  goals.forEach((goal) => {
    const totalRmb = state.expenses.reduce((sum, e) => {
      if (e.goalId !== goal.id) return sum;
      const amountRmb = e.amountRmb ?? e.amount ?? 0;
      return sum + Number(amountRmb);
    }, 0);
    const pct = goal.targetRmb > 0 ? Math.min((totalRmb / goal.targetRmb) * 100, 999) : 0;
    const over = totalRmb > goal.targetRmb;

    const wrapper = document.createElement("div");
    wrapper.className = "goal-item";

    const header = document.createElement("div");
    header.className = "goal-header";

    const title = document.createElement("p");
    title.className = "goal-title";
    title.textContent = goal.name;

    const meta = document.createElement("p");
    meta.className = "goal-meta";
    meta.textContent = `¥${totalRmb.toFixed(2)} / ¥${goal.targetRmb.toFixed(
      2
    )}  (${pct.toFixed(0)}%)${pct >= 100 ? " · goal reached" : ""}`;

    header.append(title, meta);

    const note = document.createElement("p");
    note.className = "goal-meta";
    note.textContent = goal.note || "";
    note.style.display = goal.note ? "block" : "none";

    const bar = document.createElement("div");
    bar.className = "goal-progress-bar";
    const fill = document.createElement("div");
    fill.className = "goal-progress";
    if (over) fill.classList.add("over");
    fill.style.width = `${Math.min(pct, 100)}%`;
    bar.appendChild(fill);

    const actions = document.createElement("div");
    actions.className = "goal-actions";

    const completeBtn = document.createElement("button");
    completeBtn.type = "button";
    completeBtn.className = "goal-btn goal-btn--danger";
    completeBtn.textContent = "Complete & remove";
    completeBtn.addEventListener("click", () => {
      const ok = window.confirm(
        `Remove goal "${goal.name}"? Expenses will stay in history but no longer show this goal.`
      );
      if (!ok) return;
      state.goals = state.goals.filter((g) => g.id !== goal.id);
      saveGoals();
      renderGoals();
    });

    const updateBtn = document.createElement("button");
    updateBtn.type = "button";
    updateBtn.className = "goal-btn goal-btn--accent";
    updateBtn.textContent = "Update budget";
    updateBtn.addEventListener("click", () => {
      const current = goal.targetRmb || 0;
      const input = window.prompt(
        `New target budget for "${goal.name}" (RMB):`,
        current.toString()
      );
      if (!input) return;
      const next = Number(input);
      if (!next || next <= 0) return;
      goal.targetRmb = next;
      saveGoals();
      renderGoals();
    });

    if (pct >= 100) {
      actions.append(completeBtn, updateBtn);
    } else {
      actions.append(updateBtn);
    }

    wrapper.append(header, note, bar, actions);
    fragment.appendChild(wrapper);
  });

  dom.goalsList.appendChild(fragment);

  // Update goal select in expense form
  if (dom.goalSelect) {
    dom.goalSelect.innerHTML = "";
    const noneOption = document.createElement("option");
    noneOption.value = "";
    noneOption.textContent = "No goal";
    dom.goalSelect.appendChild(noneOption);

    goals.forEach((goal) => {
      const opt = document.createElement("option");
      opt.value = goal.id;
      opt.textContent = goal.name;
      dom.goalSelect.appendChild(opt);
    });
  }
}

function renderCategoryChart() {
  if (!dom.categoryChart) return;

  const totalsByCategory = {};
  state.expenses.forEach((e) => {
    const cat = e.category || "other";
    const amtRmb = e.amountRmb ?? e.amount ?? 0;
    totalsByCategory[cat] = (totalsByCategory[cat] || 0) + amtRmb;
  });

  dom.categoryChart.innerHTML = "";
  const entries = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1]);
  if (!entries.length) return;

  const max = entries[0][1] || 1;
  const fragment = document.createDocumentFragment();

  entries.forEach(([cat, total]) => {
    const row = document.createElement("div");
    row.className = "bar-row";

    const label = document.createElement("div");
    label.className = "bar-label";
    label.textContent = cat;

    const track = document.createElement("div");
    track.className = "bar-track";
    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = `${(total / max) * 100}%`;
    track.appendChild(fill);

    const value = document.createElement("div");
    value.className = "bar-value";
    value.textContent = `¥${total.toFixed(0)}`;

    row.append(label, track, value);
    fragment.appendChild(row);
  });

  dom.categoryChart.appendChild(fragment);
}

function renderRecentChart() {
  if (!dom.recentChart) return;

  const days = 7;
  const today = new Date();
  const buckets = [];

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    buckets.push({ key, label: `${d.getDate()}/${d.getMonth() + 1}`, total: 0 });
  }

  state.expenses.forEach((e) => {
    const dateKey = e.date?.slice(0, 10);
    if (!dateKey) return;
    const bucket = buckets.find((b) => b.key === dateKey);
    if (!bucket) return;
    const amtRmb = e.amountRmb ?? e.amount ?? 0;
    bucket.total += amtRmb;
  });

  dom.recentChart.innerHTML = "";
  const max = buckets.reduce((m, b) => Math.max(m, b.total), 0) || 1;
  const fragment = document.createDocumentFragment();

  buckets.forEach((b) => {
    const row = document.createElement("div");
    row.className = "bar-row";

    const label = document.createElement("div");
    label.className = "bar-label";
    label.textContent = b.label;

    const track = document.createElement("div");
    track.className = "bar-track";
    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = `${(b.total / max) * 100}%`;
    track.appendChild(fill);

    const value = document.createElement("div");
    value.className = "bar-value";
    value.textContent = b.total ? `¥${b.total.toFixed(0)}` : "";

    row.append(label, track, value);
    fragment.appendChild(row);
  });

  dom.recentChart.appendChild(fragment);
}

function handleBudgetSubmit(event) {
  event.preventDefault();
  const amount = Number(dom.budgetInput.value);
  if (Number.isNaN(amount) || amount < 0) return;
  state.budgetEur = amount;
  saveBudget();
  updateBudgetUI();
  dom.budgetInput.value = "";
}

function handleExpenseSubmit(event) {
  event.preventDefault();
  const amountRmb = Number(dom.amountInput.value);
  const category = dom.categoryInput.value;
  const date = dom.dateInput.value;
  const note = dom.noteInput.value.trim();
  const goalId = dom.goalSelect ? dom.goalSelect.value : "";
  if (!amountRmb || !category || !date) return;

  const amountEur = amountRmb / state.rate;

  const expense = {
    id: crypto.randomUUID(),
    amountRmb,
    amountEur,
    category,
    date,
    note,
    goalId: goalId || null,
  };

  state.expenses.push(expense);
  saveExpenses();
  updateBudgetUI();
  renderExpenses();
  renderGoals();
  renderCategoryChart();
  renderRecentChart();
  dom.expenseForm.reset();
  setToday();
}

function handleReset() {
  const confirmReset = window.confirm(
    "Clear all expenses? This cannot be undone."
  );
  if (!confirmReset) return;
  state.expenses = [];
  saveExpenses();
  updateBudgetUI();
  renderExpenses();
  renderGoals();
  renderCategoryChart();
  renderRecentChart();
}

function handleExport() {
  if (!state.expenses.length) {
    alert("No expenses to export.");
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const margin = 14;
  let y = margin;

  doc.setFontSize(16);
  doc.text("China Trip Budget - Expenses", margin, y);
  y += 8;
  doc.setFontSize(10);
  doc.text(
    `Budget: ${formatCurrency(state.budgetEur, "EUR")} | Rate: 1€ = ${state.rate.toFixed(
      2
    )} RMB`,
    margin,
    y
  );
  y += 6;
  doc.text(
    `Generated: ${new Date().toLocaleString()}`,
    margin,
    y
  );
  y += 10;

  state.expenses
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .forEach((e, idx) => {
      const amountRmb = e.amountRmb ?? e.amount ?? 0;
      const amountEur = e.amountEur ?? amountRmb / state.rate;
      if (y > 280) {
        doc.addPage();
        y = margin;
      }
      doc.setFontSize(12);
      doc.text(
        `${idx + 1}. ¥${amountRmb.toFixed(2)}  (${formatCurrency(
          amountEur,
          "EUR"
        )})`,
        margin,
        y
      );
      y += 6;
      doc.setFontSize(10);
      doc.text(`Date: ${formatDate(e.date)} | Category: ${e.category}`, margin, y);
      y += 5;
      if (e.note) {
        doc.text(`Note: ${e.note}`, margin, y);
        y += 5;
      }
      if (e.goalId) {
        const goal = state.goals.find((g) => g.id === e.goalId);
        if (goal) {
          doc.text(`Goal: ${goal.name}`, margin, y);
          y += 5;
        }
      }
      y += 4;
    });

  doc.save("china-trip-expenses.pdf");
}

function initListeners() {
  dom.budgetForm.addEventListener("submit", handleBudgetSubmit);
  dom.expenseForm.addEventListener("submit", handleExpenseSubmit);
  dom.categoryFilter.addEventListener("change", renderExpenses);
  dom.sortSelect.addEventListener("change", renderExpenses);
  dom.resetBtn.addEventListener("click", handleReset);
  dom.exportBtn.addEventListener("click", handleExport);
  dom.refreshRateBtn.addEventListener("click", fetchRate);
  if (dom.goalForm) {
    dom.goalForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = dom.goalNameInput.value.trim();
      const targetRmb = Number(dom.goalAmountInput.value);
      const note = dom.goalNoteInput.value.trim();
      if (!name || !targetRmb) return;

      const goal = {
        id: crypto.randomUUID(),
        name,
        targetRmb,
        note,
      };

      state.goals.push(goal);
      saveGoals();
      renderGoals();
      dom.goalForm.reset();
    });
  }
}

function init() {
  loadState();
  initListeners();
  setToday();
  updateBudgetUI();
  renderExpenses();
  renderGoals();
  renderCategoryChart();
  renderRecentChart();
  // Only fetch rate on first load to avoid excessive calls; user can refresh.
  if (!state.rateFetchedAt) {
    fetchRate();
  }
}

init();

