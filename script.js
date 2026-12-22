// ExpenseFlow - Main JavaScript

const balanceEl = document.getElementById("balance");
const incomeEl = document.getElementById("income");
const expensesEl = document.getElementById("expenses");
const transactionList = document.getElementById("transactionList");
const modal = document.getElementById("transactionModal");
const form = document.getElementById("transactionForm");

const addBtn = document.getElementById("addBtn");
const closeBtn = document.getElementById("closeBtn");

const titleInput = document.getElementById("title");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const typeInput = document.getElementById("type");
const dateInput = document.getElementById("date");

const searchInput = document.getElementById("searchInput");
const filterType = document.getElementById("filterType");
const filterCategory = document.getElementById("filterCategory");

let transactions = [];
try {
    const savedData = JSON.parse(localStorage.getItem("expenseFlowData") || "[]");
    transactions = Array.isArray(savedData) ? savedData : [];
} catch {
    transactions = [];
}

let editingId = null;
let expenseChart = null;

const formatMoney = amount =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(amount);

function saveData() {
    localStorage.setItem("expenseFlowData", JSON.stringify(transactions));
}

function updateDashboard() {
    const income = transactions
        .filter(t => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0);

    const expenses = transactions
        .filter(t => t.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0);

    balanceEl.textContent = formatMoney(income - expenses);
    incomeEl.textContent = formatMoney(income);
    expensesEl.textContent = formatMoney(expenses);

    document.getElementById("transactionCount").textContent = transactions.length;

    const expenseTransactions = transactions.filter(t => t.type === "expense");
    const averageExpense = expenseTransactions.length
        ? expenses / expenseTransactions.length
        : 0;

    document.getElementById("averageExpense").textContent = formatMoney(averageExpense);

    const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0;
    document.getElementById("savingsRate").textContent = savingsRate.toFixed(1) + "%";

    updateChart();
}

function renderTransactions() {
    const search = searchInput.value.toLowerCase();
    const type = filterType.value;
    const category = filterCategory.value;

    const filtered = transactions.filter(t => {
        const matchesSearch = t.title.toLowerCase().includes(search);
        const matchesType = type === "all" || t.type === type;
        const matchesCategory = category === "all" || t.category === category;
        return matchesSearch && matchesType && matchesCategory;
    });

    transactionList.innerHTML = "";

    if (filtered.length === 0) {
        transactionList.innerHTML = `
            <tr><td colspan="6" style="text-align:center;color:#9299aa">
                No transactions found.
            </td></tr>`;
        return;
    }

    filtered.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

    filtered.forEach(t => {
        const row = document.createElement("tr");

        const titleCell = document.createElement("td");
        titleCell.textContent = t.title;

        const categoryCell = document.createElement("td");
        categoryCell.textContent = t.category;

        const dateCell = document.createElement("td");
        dateCell.textContent = t.date;

        const typeCell = document.createElement("td");
        typeCell.textContent = t.type.charAt(0).toUpperCase() + t.type.slice(1);

        const amountCell = document.createElement("td");
        amountCell.textContent = (t.type === "income" ? "+" : "-") + formatMoney(t.amount);
        amountCell.className = t.type === "income" ? "income-text" : "expense-text";

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "action-btn edit-btn";
        editButton.addEventListener("click", () => editTransaction(t.id));

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "action-btn";
        deleteButton.addEventListener("click", () => deleteTransaction(t.id));

        actionCell.append(editButton, deleteButton);
        row.append(titleCell, categoryCell, dateCell, typeCell, amountCell, actionCell);
        transactionList.appendChild(row);
    });
}

function openModal() {
    modal.classList.add("show");
}

function closeModal() {
    modal.classList.remove("show");
    form.reset();
    editingId = null;
    document.getElementById("modalTitle").textContent = "Add Transaction";
    dateInput.value = new Date().toLocaleDateString("en-CA");
}

addBtn.addEventListener("click", () => {
    closeModal();
    openModal();
});

closeBtn.addEventListener("click", closeModal);

modal.addEventListener("click", e => {
    if (e.target === modal) closeModal();
});

document.addEventListener("keydown", e => {
    if (e.key === "Escape" && modal.classList.contains("show")) closeModal();
});

form.addEventListener("submit", e => {
    e.preventDefault();

    const title = titleInput.value.trim();
    const amount = Number(amountInput.value);
    const category = categoryInput.value;
    const type = typeInput.value;
    const date = dateInput.value;

    if (!title || !Number.isFinite(amount) || amount <= 0 || !category || !date) {
        alert("Please enter valid transaction details.");
        return;
    }

    if (editingId !== null) {
        const transaction = transactions.find(t => t.id === editingId);
        if (transaction) Object.assign(transaction, { title, amount, category, type, date });
    } else {
        transactions.push({ id: Date.now(), title, amount, category, type, date });
    }

    saveData();
    renderTransactions();
    updateDashboard();
    closeModal();
});

function editTransaction(id) {
    const t = transactions.find(item => item.id === id);
    if (!t) return;

    editingId = id;
    titleInput.value = t.title;
    amountInput.value = t.amount;
    categoryInput.value = t.category;
    typeInput.value = t.type;
    dateInput.value = t.date;

    document.getElementById("modalTitle").textContent = "Edit Transaction";
    openModal();
}

function deleteTransaction(id) {
    if (!confirm("Are you sure you want to delete this transaction?")) return;

    transactions = transactions.filter(t => t.id !== id);
    saveData();
    renderTransactions();
    updateDashboard();
}

searchInput.addEventListener("input", renderTransactions);
filterType.addEventListener("change", renderTransactions);
filterCategory.addEventListener("change", renderTransactions);

function updateChart() {
    const categoryTotals = {};

    transactions.filter(t => t.type === "expense").forEach(t => {
        categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    });

    const labels = Object.keys(categoryTotals);
    const values = Object.values(categoryTotals);
    const ctx = document.getElementById("expenseChart");

    if (expenseChart) expenseChart.destroy();

    expenseChart = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: ["#8b5cf6", "#22c55e", "#f87171", "#eab308", "#38bdf8", "#ec4899", "#f97316"],
                borderWidth: 0,
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom",
                    labels: { color: "#cbd5e1", padding: 18 }
                }
            }
        }
    });
}

dateInput.value = new Date().toLocaleDateString("en-CA");
renderTransactions();
updateDashboard();
