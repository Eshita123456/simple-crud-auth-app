const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");

/* ================= LOAD TASKS ================= */
async function loadTasks() {
  const res = await fetch("/tasks");

  // If session expired or not logged in
  if (res.status === 401) {
    alert("Session expired. Please login again.");
    window.location.href = "/";
    return;
  }

  const tasks = await res.json();
  taskList.innerHTML = "";

  if (tasks.length === 0) {
    taskList.innerHTML = "<li>No notes/tasks found</li>";
    return;
  }

  tasks.forEach(task => {
    const li = document.createElement("li");
    li.innerHTML = `
      ${task.title}
      <button onclick="editTask(${task.id})">Edit</button>
      <button onclick="deleteTask(${task.id})">Delete</button>
    `;
    taskList.appendChild(li);
  });
}

/* ================= ADD TASK ================= */
async function addTask() {
  const title = taskInput.value.trim();
  if (!title) {
    alert("Please enter a note or task");
    return;
  }

  await fetch("/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title })
  });

  taskInput.value = "";
  loadTasks();
}

/* ================= EDIT TASK ================= */
async function editTask(id) {
  const title = prompt("Edit note / task");
  if (!title || !title.trim()) return;

  await fetch(`/tasks/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: title.trim() })
  });

  loadTasks();
}

/* ================= DELETE TASK ================= */
async function deleteTask(id) {
  const confirmDelete = confirm("Are you sure you want to delete this item?");
  if (!confirmDelete) return;

  await fetch(`/tasks/${id}`, { method: "DELETE" });
  loadTasks();
}

/* ================= INIT ================= */
loadTasks();
