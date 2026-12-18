const $ = (selector) => document.querySelector(selector);
const taskDialog = $("#task-dialog");
const taskForm = $("#task-form");
const taskList = $("#task-list");
let tasks = JSON.parse(localStorage.getItem("studybloom-tasks") || "[]");
let subjects = JSON.parse(localStorage.getItem("studybloom-subjects") || '["Web Development","Mathematics","English"]');

const today = new Date();
$("#today-label").textContent = today.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

function save() {
  localStorage.setItem("studybloom-tasks", JSON.stringify(tasks));
  localStorage.setItem("studybloom-subjects", JSON.stringify(subjects));
}
function renderTasks() {
  const filter = $("#task-filter").value;
  const shown = tasks.filter(t => filter === "all" || (filter === "active" ? !t.done : t.done));
  taskList.innerHTML = "";
  if (!shown.length) {
    taskList.innerHTML = `<div class="empty-state"><span>✿</span><strong>${tasks.length ? "Nothing in this view" : "Your study list is waiting"}</strong><p>${tasks.length ? "Try another filter or add a new task." : "Add your first task to get started."}</p></div>`;
  }
  shown.forEach(task => {
    const item = document.createElement("article");
    item.className = `task-item${task.done ? " done" : ""}`;
    const check = document.createElement("input");
    check.type = "checkbox"; check.className = "task-check"; check.checked = task.done;
    check.setAttribute("aria-label", `Mark ${task.title} complete`);
    check.addEventListener("change", () => { task.done = check.checked; save(); render(); });
    const info = document.createElement("div"); info.className = "task-info";
    const title = document.createElement("div"); title.className = "task-title"; title.textContent = task.title;
    const meta = document.createElement("div"); meta.className = "task-meta";
    meta.textContent = [task.subject || "General", task.date ? `Due ${new Date(`${task.date}T00:00:00`).toLocaleDateString()}` : "No due date"].join(" · ");
    info.append(title, meta);
    const priority = document.createElement("span"); priority.className = `priority ${task.priority}`; priority.textContent = task.priority;
    const del = document.createElement("button"); del.className = "delete-btn"; del.type = "button"; del.textContent = "×"; del.setAttribute("aria-label", `Delete ${task.title}`);
    del.addEventListener("click", () => { tasks = tasks.filter(t => t.id !== task.id); save(); render(); });
    item.append(check, info, priority, del); taskList.append(item);
  });
  const total = tasks.length, completed = tasks.filter(t => t.done).length;
  const due = tasks.filter(t => !t.done && t.date && daysUntil(t.date) >= 0 && daysUntil(t.date) <= 7).length;
  const percent = total ? Math.round(completed / total * 100) : 0;
  $("#total-count").textContent = total; $("#completed-count").textContent = completed;
  $("#due-count").textContent = due; $("#progress-value").textContent = `${percent}%`;
  $("#ring-value").textContent = `${percent}%`;
  $("#progress-ring").style.background = `conic-gradient(var(--purple) ${percent}%, #eeeaf5 ${percent}%)`;
}
function daysUntil(date) {
  const target = new Date(`${date}T00:00:00`);
  const start = new Date(); start.setHours(0,0,0,0);
  return Math.round((target - start) / 86400000);
}
function renderSubjects() {
  const container = $("#subject-list"); container.innerHTML = "";
  subjects.forEach(subject => {
    const chip = document.createElement("span"); chip.className = "subject-chip"; chip.textContent = subject;
    container.append(chip);
  });
}
function render() { renderTasks(); renderSubjects(); }

$("#open-task-modal").addEventListener("click", () => taskDialog.showModal());
$("#close-modal").addEventListener("click", () => taskDialog.close());
$("#cancel-modal").addEventListener("click", () => taskDialog.close());
$("#task-filter").addEventListener("change", renderTasks);

taskForm.addEventListener("submit", event => {
  event.preventDefault();
  const title = $("#task-title").value.trim();
  if (!title) return;
  tasks.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    title, subject: $("#task-subject").value.trim(),
    date: $("#task-date").value, priority: $("#task-priority").value, done: false
  });
  save(); render(); taskForm.reset(); taskDialog.close();
});

$("#subject-form").addEventListener("submit", event => {
  event.preventDefault();
  const input = $("#subject-name"), value = input.value.trim();
  if (!value || subjects.some(s => s.toLowerCase() === value.toLowerCase())) return;
  subjects.push(value); input.value = ""; save(); renderSubjects();
});

render();
