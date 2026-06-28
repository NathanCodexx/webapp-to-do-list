(function () {
  'use strict';

  const STORAGE_KEY = 'taskflow-tasks';

  /** @type {Array<{id:string,title:string,description:string,priority:string,dueDate:string|null,dueTime:string|null,duration:number|null,completed:boolean,createdAt:string}>} */
  let tasks = [];
  let currentFilter = 'all';
  let pendingDeleteId = null;

  // DOM refs
  const taskForm = document.getElementById('task-form');
  const taskTitle = document.getElementById('task-title');
  const taskDescription = document.getElementById('task-description');
  const taskPriority = document.getElementById('task-priority');
  const taskDue = document.getElementById('task-due');
  const taskTime = document.getElementById('task-time');
  const taskDuration = document.getElementById('task-duration');
  const submitBtn = document.getElementById('submit-btn');
  const taskList = document.getElementById('task-list');
  const emptyState = document.getElementById('empty-state');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const clearCompletedBtn = document.getElementById('clear-completed');
  const statTotal = document.getElementById('stat-total');
  const statActive = document.getElementById('stat-active');
  const statDone = document.getElementById('stat-done');

  const editModal = document.getElementById('edit-modal');
  const editForm = document.getElementById('edit-form');
  const editId = document.getElementById('edit-id');
  const editTitle = document.getElementById('edit-title');
  const editDescription = document.getElementById('edit-description');
  const editPriority = document.getElementById('edit-priority');
  const editDue = document.getElementById('edit-due');
  const editTime = document.getElementById('edit-time');
  const editDuration = document.getElementById('edit-duration');

  const deleteModal = document.getElementById('delete-modal');
  const deleteMessage = document.getElementById('delete-message');
  const confirmDeleteBtn = document.getElementById('confirm-delete');

  // ── Storage ────────────────────────────────────────────────

  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      tasks = raw ? JSON.parse(raw) : [];
      tasks = tasks.map((task) => ({
        ...task,
        dueTime: task.dueTime ?? null,
        duration: task.duration ?? null,
      }));
    } catch {
      tasks = [];
    }
  }

  function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  // ── Helpers ────────────────────────────────────────────────

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function formatDueDate(dateStr, timeStr) {
    if (!dateStr) return null;

    const due = new Date(dateStr + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    let label;

    if (due.getTime() === today.getTime()) label = 'Today';
    else if (due.getTime() === tomorrow.getTime()) label = 'Tomorrow';
    else label = due.toLocaleDateString('en-US', options);

    if (timeStr) {
      label += ` at ${formatTime(timeStr)}`;
    }

    return {
      label,
      className: due < today ? 'overdue' : due.getTime() === today.getTime() ? 'today' : '',
    };
  }

  function formatTime(timeStr) {
    if (!timeStr) return '';
    const [hours, minutes] = timeStr.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  function formatDuration(minutes) {
    if (!minutes) return null;
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (mins === 0) return hours === 1 ? '1 hr' : `${hours} hrs`;
    return `${hours} hr ${mins} min`;
  }

  function parseDuration(value) {
    if (!value) return null;
    const minutes = parseInt(value, 10);
    return Number.isNaN(minutes) ? null : minutes;
  }

  function isOverdue(task) {
    if (!task.dueDate || task.completed) return false;

    const now = new Date();
    const due = new Date(task.dueDate + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (due < today) return true;

    if (due.getTime() === today.getTime() && task.dueTime) {
      const [hours, minutes] = task.dueTime.split(':').map(Number);
      const dueDateTime = new Date();
      dueDateTime.setHours(hours, minutes, 0, 0);
      return now > dueDateTime;
    }

    return false;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function getFilteredTasks() {
    switch (currentFilter) {
      case 'active':
        return tasks.filter((t) => !t.completed);
      case 'completed':
        return tasks.filter((t) => t.completed);
      default:
        return tasks;
    }
  }

  function sortTasks(list) {
    return [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (pDiff !== 0) return pDiff;
      if (a.dueDate && b.dueDate) {
        const dateDiff = a.dueDate.localeCompare(b.dueDate);
        if (dateDiff !== 0) return dateDiff;
        if (a.dueTime && b.dueTime) return a.dueTime.localeCompare(b.dueTime);
        if (a.dueTime) return -1;
        if (b.dueTime) return 1;
        return 0;
      }
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }

  // ── Modal helpers ──────────────────────────────────────────

  function openModal(modal) {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modal) {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function closeAllModals() {
    closeModal(editModal);
    closeModal(deleteModal);
    pendingDeleteId = null;
  }

  // ── CRUD ───────────────────────────────────────────────────

  function addTask(data) {
    const task = {
      id: generateId(),
      title: data.title.trim(),
      description: data.description.trim(),
      priority: data.priority,
      dueDate: data.dueDate || null,
      dueTime: data.dueTime || null,
      duration: data.duration,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    tasks.unshift(task);
    saveTasks();
    render();
  }

  function updateTask(id, data) {
    const index = tasks.findIndex((t) => t.id === id);
    if (index === -1) return;

    tasks[index] = {
      ...tasks[index],
      title: data.title.trim(),
      description: data.description.trim(),
      priority: data.priority,
      dueDate: data.dueDate || null,
      dueTime: data.dueTime || null,
      duration: data.duration,
    };
    saveTasks();
    render();
  }

  function toggleComplete(id) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    saveTasks();
    render();
  }

  function deleteTask(id) {
    tasks = tasks.filter((t) => t.id !== id);
    saveTasks();
    render();
  }

  function clearCompleted() {
    tasks = tasks.filter((t) => !t.completed);
    saveTasks();
    render();
  }

  // ── Render ─────────────────────────────────────────────────

  function updateStats() {
    const total = tasks.length;
    const done = tasks.filter((t) => t.completed).length;
    const active = total - done;

    statTotal.textContent = total;
    statActive.textContent = active;
    statDone.textContent = done;

    clearCompletedBtn.disabled = done === 0;
  }

  function renderTaskItem(task) {
    const li = document.createElement('li');
    li.className = 'task-item';
    if (task.completed) li.classList.add('completed');
    if (isOverdue(task)) li.classList.add('overdue');
    li.dataset.id = task.id;

    const dueInfo = formatDueDate(task.dueDate, task.dueTime);
    const dueBadge = dueInfo
      ? `<span class="badge badge-due ${dueInfo.className}">📅 ${escapeHtml(dueInfo.label)}</span>`
      : '';

    const timeBadge = task.dueTime && !task.dueDate
      ? `<span class="badge badge-time">🕐 ${escapeHtml(formatTime(task.dueTime))}</span>`
      : '';

    const durationLabel = formatDuration(task.duration);
    const durationBadge = durationLabel
      ? `<span class="badge badge-duration">⏱ ${escapeHtml(durationLabel)}</span>`
      : '';

    const descHtml = task.description
      ? `<p class="task-description">${escapeHtml(task.description)}</p>`
      : '';

    li.innerHTML = `
      <input
        type="checkbox"
        class="task-checkbox"
        ${task.completed ? 'checked' : ''}
        aria-label="Mark '${escapeHtml(task.title)}' as ${task.completed ? 'incomplete' : 'complete'}"
      >
      <div class="task-body">
        <p class="task-title">${escapeHtml(task.title)}</p>
        ${descHtml}
        <div class="task-meta">
          <span class="badge badge-priority-${task.priority}">${task.priority}</span>
          ${dueBadge}
          ${timeBadge}
          ${durationBadge}
        </div>
      </div>
      <div class="task-actions">
        <button type="button" class="task-action-btn edit" aria-label="Edit task">✏️</button>
        <button type="button" class="task-action-btn delete" aria-label="Delete task">🗑️</button>
      </div>
    `;

    const checkbox = li.querySelector('.task-checkbox');
    checkbox.addEventListener('change', () => toggleComplete(task.id));

    li.querySelector('.edit').addEventListener('click', () => openEditModal(task));
    li.querySelector('.delete').addEventListener('click', () => openDeleteModal(task));

    return li;
  }

  function render() {
    const filtered = sortTasks(getFilteredTasks());

    taskList.innerHTML = '';

    filtered.forEach((task) => {
      taskList.appendChild(renderTaskItem(task));
    });

    const hasVisible = filtered.length > 0;
    emptyState.classList.toggle('hidden', hasVisible);

    if (!hasVisible && tasks.length > 0) {
      emptyState.querySelector('h2').textContent = 'No matching tasks';
      emptyState.querySelector('p').textContent = `No ${currentFilter} tasks to show.`;
      emptyState.classList.remove('hidden');
    } else if (tasks.length === 0) {
      emptyState.querySelector('h2').textContent = 'No tasks yet';
      emptyState.querySelector('p').textContent = 'Add your first task above to get started.';
    }

    updateStats();
  }

  // ── Edit / Delete modals ───────────────────────────────────

  function openEditModal(task) {
    editId.value = task.id;
    editTitle.value = task.title;
    editDescription.value = task.description;
    editPriority.value = task.priority;
    editDue.value = task.dueDate || '';
    editTime.value = task.dueTime || '';
    editDuration.value = task.duration ? String(task.duration) : '';
    openModal(editModal);
    editTitle.focus();
  }

  function openDeleteModal(task) {
    pendingDeleteId = task.id;
    deleteMessage.textContent = `Are you sure you want to delete "${task.title}"? This action cannot be undone.`;
    openModal(deleteModal);
    confirmDeleteBtn.focus();
  }

  // ── Event listeners ────────────────────────────────────────

  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const title = taskTitle.value.trim();
    if (!title) return;

    addTask({
      title,
      description: taskDescription.value,
      priority: taskPriority.value,
      dueDate: taskDue.value,
      dueTime: taskTime.value,
      duration: parseDuration(taskDuration.value),
    });

    taskForm.reset();
    taskPriority.value = 'medium';
    taskTitle.focus();
  });

  editForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const title = editTitle.value.trim();
    if (!title) return;

    updateTask(editId.value, {
      title,
      description: editDescription.value,
      priority: editPriority.value,
      dueDate: editDue.value,
      dueTime: editTime.value,
      duration: parseDuration(editDuration.value),
    });

    closeModal(editModal);
  });

  confirmDeleteBtn.addEventListener('click', () => {
    if (pendingDeleteId) {
      deleteTask(pendingDeleteId);
    }
    closeAllModals();
  });

  clearCompletedBtn.addEventListener('click', clearCompleted);

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
      });
      render();
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', closeAllModals);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
  });

  // Set min date for due date inputs to today
  const todayStr = new Date().toISOString().split('T')[0];
  taskDue.setAttribute('min', todayStr);

  // ── Init ───────────────────────────────────────────────────

  loadTasks();
  render();
})();
