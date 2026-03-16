// =============================================
//  app.js – Interactive To-Do List
//  Week 2 JavaScript Fundamentals Project
// =============================================

// ── 1. STATE ─────────────────────────────────
// We load tasks from localStorage (so they persist after reload).
// If nothing is saved yet, we start with an empty array [].
let tasks = JSON.parse(localStorage.getItem("tasks")) || [];

// Tracks which filter button is currently active
let currentFilter = "all";

// ── 2. UTILITY FUNCTIONS ─────────────────────

/**
 * save() – Saves the tasks array to localStorage as a JSON string.
 * Called every time tasks change.
 */
function save() {
  localStorage.setItem("tasks", JSON.stringify(tasks));
}

/**
 * getFiltered() – Returns a filtered copy of tasks based on currentFilter.
 * Uses Array.filter() – an ES6 iteration method.
 */
function getFiltered() {
  if (currentFilter === "pending") return tasks.filter((t) => !t.done);
  if (currentFilter === "done")    return tasks.filter((t) =>  t.done);
  return tasks; // "all" – return everything
}

/**
 * formatDate(timestamp) – Converts a Unix timestamp to a readable date string.
 * Uses the built-in Date object and toLocaleDateString().
 */
function formatDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/**
 * escapeHTML(str) – Sanitizes user input to prevent XSS attacks.
 * Replaces dangerous characters like < > & with safe HTML entities.
 */
function escapeHTML(str) {
  const map = {
    "&":  "&amp;",
    "<":  "&lt;",
    ">":  "&gt;",
    '"':  "&quot;",
    "'":  "&#39;",
  };
  return str.replace(/[&<>"']/g, (char) => map[char]);
}

// ── 3. RENDER FUNCTION ───────────────────────

/**
 * render() – The main "draw everything" function.
 * Reads the tasks array and updates the entire UI.
 * Called after every state change (add, delete, toggle, filter).
 */
function render() {
  const listEl   = document.getElementById("taskList");
  const emptyEl  = document.getElementById("emptyState");
  const filtered = getFiltered();

  // --- Update stats ---
  const total   = tasks.length;
  const done    = tasks.filter((t) => t.done).length;
  const pending = total - done;

  document.getElementById("totalCount").textContent   = total;
  document.getElementById("doneCount").textContent    = done;
  document.getElementById("pendingCount").textContent = pending;
  document.getElementById("footerText").textContent   =
    pending > 0
      ? `${pending} task${pending !== 1 ? "s" : ""} left`
      : total === 0 ? "" : "All done! 🎉";

  // --- Build task list ---
  listEl.innerHTML = ""; // Clear old content before re-rendering

  if (filtered.length === 0) {
    emptyEl.style.display = "block";
  } else {
    emptyEl.style.display = "none";

    // Loop through each task using forEach (ES6 iteration method)
    filtered.forEach((task) => {
      // Create a new <div> element for each task
      const item = document.createElement("div");
      item.className = "task-item" + (task.done ? " done" : "");
      item.dataset.id = task.id;

      // Set the inner HTML using a template literal (ES6 feature)
      item.innerHTML = `
        <button class="check-btn" title="Mark complete" aria-label="Toggle complete">
          <svg class="check-icon" viewBox="0 0 12 10" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M1 5l3.5 3.5L11 1" stroke="#000" stroke-width="2.2"
              stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <span class="task-text">${escapeHTML(task.text)}</span>
        <span class="task-date">${formatDate(task.createdAt)}</span>
        <button class="del-btn" title="Delete task" aria-label="Delete task">✕</button>
      `;

      // Attach event listeners to the buttons inside this card
      item.querySelector(".check-btn").addEventListener("click", () => {
        toggleTask(task.id, item);
      });

      item.querySelector(".del-btn").addEventListener("click", () => {
        deleteTask(task.id);
      });

      listEl.appendChild(item);
    });
  }
}

// ── 4. CRUD ACTIONS ──────────────────────────

/**
 * addTask() – Reads the input field and adds a new task object to the array.
 * Demonstrates: form validation, object creation, array methods.
 */
function addTask() {
  const input = document.getElementById("taskInput");
  const text  = input.value.trim(); // trim() removes leading/trailing spaces

  // Basic form validation: don't allow empty tasks
  if (text === "") {
    input.classList.add("error");
    input.focus();
    setTimeout(() => input.classList.remove("error"), 1000);
    return; // Stop the function here
  }

  // Create a new task object (ES6 object literal)
  const newTask = {
    id:        Date.now(),  // unique ID using current timestamp
    text:      text,
    done:      false,
    createdAt: Date.now(),
  };

  // unshift() adds to the FRONT of the array (newest task appears first)
  tasks.unshift(newTask);

  save();   // persist to localStorage
  render(); // update the UI

  input.value = ""; // clear the input
  input.focus();
}

/**
 * toggleTask(id, el) – Flips the done status of a task.
 * Demonstrates: Array.map() to create a new updated array.
 */
function toggleTask(id, el) {
  // map() goes through every task and returns a new array
  // If the task id matches, we flip done; otherwise return it unchanged
  tasks = tasks.map((t) =>
    t.id === id ? { ...t, done: !t.done } : t
  );

  save();

  // Small pop animation for feedback
  el.classList.add("pop");
  el.addEventListener("animationend", () => el.classList.remove("pop"), { once: true });

  render();
}

/**
 * deleteTask(id) – Removes a task from the array by its id.
 * Demonstrates: Array.filter() to exclude the deleted item.
 */
function deleteTask(id) {
  // filter() returns a new array with only the tasks that DON'T match the id
  tasks = tasks.filter((t) => t.id !== id);
  save();
  render();
}

/**
 * clearCompleted() – Removes all tasks marked as done.
 */
function clearCompleted() {
  tasks = tasks.filter((t) => !t.done);
  save();
  render();
}

// ── 5. FETCH API DEMO ────────────────────────
// The assignment requires use of fetch() to hit a public API.
// We fetch a random activity from the Bored API and pre-fill the input
// when the page loads — just as an example of fetch() in action.

async function fetchSuggestedTask() {
  try {
    const response = await fetch("https://www.boredapi.com/api/activity");

    // Check if the network request was successful
    if (!response.ok) throw new Error("Network response was not ok");

    const data = await response.json(); // parse JSON response

    // If the input is empty, pre-fill it with the fetched suggestion
    const input = document.getElementById("taskInput");
    if (input && input.value === "") {
      input.placeholder = `e.g. "${data.activity}"`;
    }
  } catch (error) {
    // Silently fail — the app still works without the API
    console.log("Fetch suggestion failed (offline or API down):", error.message);
  }
}

// ── 6. EVENT LISTENERS ───────────────────────

// Add button click
document.getElementById("addBtn").addEventListener("click", addTask);

// Enter key in the input field (keydown event)
document.getElementById("taskInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") addTask();
});

// Filter buttons – using querySelectorAll to get all of them at once
document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    // Remove "active" from all buttons, then add to the clicked one
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter; // read the data-filter attribute
    render();
  });
});

// Clear completed button
document.getElementById("clearBtn").addEventListener("click", clearCompleted);

// ── 7. INITIALISE ─────────────────────────────
// Run once when the page loads
render();
fetchSuggestedTask();
