const STORAGE_KEY = "taskflow.todos.v1";

const todoForm = document.getElementById("todoForm");
const taskInput = document.getElementById("taskInput");
const prioritySelect = document.getElementById("prioritySelect");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const todoList = document.getElementById("todoList");
const emptyState = document.getElementById("emptyState");
const stats = document.getElementById("stats");
const filterButtons = document.querySelectorAll("[data-filter]");
const clearCompletedBtn = document.getElementById("clearCompletedBtn");
const clearAllBtn = document.getElementById("clearAllBtn");

let todos = loadTodos();
let currentFilter = "all";

todoForm.addEventListener("submit", onAddTask);
todoList.addEventListener("click", onListClick);
searchInput.addEventListener("input", render);
sortSelect.addEventListener("change", render);
clearCompletedBtn.addEventListener("click", onClearCompleted);
clearAllBtn.addEventListener("click", onClearAll);

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    filterButtons.forEach((btn) => btn.classList.remove("active"));
    button.classList.add("active");
    render();
  });
});

render();

function onAddTask(event) {
  event.preventDefault();

  const text = taskInput.value.trim();
  if (!text) {
    taskInput.focus();
    return;
  }

  const todo = {
    id: crypto.randomUUID(),
    text,
    priority: prioritySelect.value,
    completed: false,
    createdAt: Date.now(),
  };

  todos.unshift(todo);
  persistTodos();
  todoForm.reset();
  prioritySelect.value = "medium";
  taskInput.focus();
  render();
}

function onListClick(event) {
  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;

  const item = actionButton.closest(".todo-item");
  if (!item) return;

  const todoId = item.dataset.id;
  const action = actionButton.dataset.action;

  if (action === "toggle") {
    toggleTodo(todoId);
  }

  if (action === "edit") {
    editTodo(todoId);
  }

  if (action === "delete") {
    deleteTodo(todoId);
  }
}

function toggleTodo(todoId) {
  todos = todos.map((todo) =>
    todo.id === todoId ? { ...todo, completed: !todo.completed } : todo
  );
  persistTodos();
  render();
}

function editTodo(todoId) {
  const todo = todos.find((entry) => entry.id === todoId);
  if (!todo) return;

  const updated = window.prompt("Edit task", todo.text);
  if (updated === null) return;

  const clean = updated.trim();
  if (!clean) return;

  todos = todos.map((entry) =>
    entry.id === todoId ? { ...entry, text: clean } : entry
  );

  persistTodos();
  render();
}

function deleteTodo(todoId) {
  todos = todos.filter((todo) => todo.id !== todoId);
  persistTodos();
  render();
}

function onClearCompleted() {
  todos = todos.filter((todo) => !todo.completed);
  persistTodos();
  render();
}

function onClearAll() {
  if (!todos.length) return;

  const shouldClear = window.confirm("Remove all tasks?");
  if (!shouldClear) return;

  todos = [];
  persistTodos();
  render();
}

function render() {
  const result = getVisibleTodos();
  const visibleTodos = result.visibleTodos;

  todoList.innerHTML = visibleTodos.map(createTodoMarkup).join("");
  emptyState.style.display = visibleTodos.length ? "none" : "block";

  const total = todos.length;
  const completed = todos.filter((todo) => todo.completed).length;
  const active = total - completed;
  stats.textContent = `${total} total | ${active} active | ${completed} completed`;
}

function getVisibleTodos() {
  const query = searchInput.value.trim().toLowerCase();
  let filtered = [...todos];

  if (currentFilter === "active") {
    filtered = filtered.filter((todo) => !todo.completed);
  }

  if (currentFilter === "completed") {
    filtered = filtered.filter((todo) => todo.completed);
  }

  if (query) {
    filtered = filtered.filter((todo) =>
      todo.text.toLowerCase().includes(query)
    );
  }

  const sortMode = sortSelect.value;
  filtered.sort((a, b) => compareBySortMode(a, b, sortMode));

  return { visibleTodos: filtered };
}

function compareBySortMode(a, b, mode) {
  if (mode === "oldest") return a.createdAt - b.createdAt;
  if (mode === "az") return a.text.localeCompare(b.text);

  if (mode === "priority") {
    const rank = { high: 0, medium: 1, low: 2 };
    if (rank[a.priority] !== rank[b.priority]) {
      return rank[a.priority] - rank[b.priority];
    }
    return b.createdAt - a.createdAt;
  }

  return b.createdAt - a.createdAt;
}

function createTodoMarkup(todo) {
  const safeText = escapeHtml(todo.text);
  const formattedTime = new Date(todo.createdAt).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return `
    <li class="todo-item ${todo.completed ? "completed" : ""}" data-id="${
    todo.id
  }">
      <button class="status-btn" data-action="toggle" aria-label="Toggle complete">
        ${todo.completed ? "✓" : ""}
      </button>

      <div class="task-main">
        <p class="task-text">${safeText}</p>
        <div class="task-meta">
          <span class="badge ${todo.priority}">${todo.priority}</span>
          <span class="time-stamp">${formattedTime}</span>
        </div>
      </div>

      <div class="item-actions">
        <button class="icon-btn" data-action="edit" aria-label="Edit task">Edit</button>
        <button class="icon-btn delete" data-action="delete" aria-label="Delete task">Delete</button>
      </div>
    </li>
  `;
}

function persistTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(isValidTodoShape);
  } catch (error) {
    return [];
  }
}

function isValidTodoShape(todo) {
  return (
    todo &&
    typeof todo.id === "string" &&
    typeof todo.text === "string" &&
    typeof todo.priority === "string" &&
    typeof todo.completed === "boolean" &&
    typeof todo.createdAt === "number"
  );
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
