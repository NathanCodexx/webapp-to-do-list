# NathanCodexx Technologies — To-Do List

A modern, feature-rich to-do list web application built with vanilla HTML, CSS, and JavaScript. Organize tasks with priorities, due dates, times, and durations — all stored locally in your browser.

![Tech Stack](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![Tech Stack](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![Tech Stack](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)

---

## Features

### Task Management
- **Add** tasks with title, description, priority, due date, time, and duration
- **Edit** tasks via a modal dialog
- **Delete** tasks with confirmation
- **Mark complete** with a checkbox (strikethrough styling applied)

### Task Details
| Field       | Description                                      |
|-------------|--------------------------------------------------|
| Title       | Required task name (max 120 characters)          |
| Description | Optional notes (max 300 characters)              |
| Priority    | Low, Medium, or High                             |
| Due Date    | Optional calendar date                           |
| Time        | Optional scheduled time                          |
| Duration    | 15 min to 4 hours                                |

### Organization
- **Filters** — view All, Active, or Completed tasks
- **Sorting** — tasks ordered by completion status, priority, due date, and time
- **Stats bar** — live counts for total, active, and completed tasks
- **Overdue detection** — highlights tasks past their due date or time

### User Experience
- Vibrant dark theme with purple, teal, and coral accents
- Responsive layout for desktop and mobile
- Smooth animations and modal dialogs
- Keyboard support (Escape closes modals)
- **localStorage** persistence — tasks survive page refresh

---

## Project Structure

```
webapp-to-do-list/
├── index.html          # App markup and modals
├── css/
│   └── styles.css      # Theme, layout, and component styles
├── js/
│   └── app.js          # Task logic, rendering, and storage
└── README.md
```

---

## Getting Started

No build tools or dependencies are required. The app runs entirely in the browser.

### Option 1 — Open directly

Double-click `index.html`, or run:

```powershell
start index.html
```

### Option 2 — Local server (recommended)

Serving the folder avoids potential browser restrictions on local file access:

```powershell
npx serve .
```

Then open the URL shown in the terminal (typically `http://localhost:3000`).

---

## Usage

1. **Add a task** — enter a title, optionally fill in details, then click **Add Task**.
2. **Complete a task** — check the box on the left of any task.
3. **Edit a task** — click the ✏️ button to open the edit modal.
4. **Delete a task** — click the 🗑️ button and confirm in the dialog.
5. **Filter tasks** — use the All / Active / Completed tabs above the list.
6. **Clear completed** — remove all finished tasks with one click.

Task badges show at a glance:
- **Priority** — color-coded (blue / amber / coral)
- **Due date** — with optional time (e.g. *Today at 2:30 PM*)
- **Duration** — estimated time to complete

---

## Data Storage

Tasks are saved to the browser's **localStorage** under the key `taskflow-tasks`. Data stays on your device and is not sent to any server.

To reset all tasks, clear site data for the page in your browser's developer tools, or run in the console:

```javascript
localStorage.removeItem('taskflow-tasks');
location.reload();
```

---

## Browser Support

Works in all modern browsers that support:
- ES6+ JavaScript
- CSS custom properties (variables)
- `localStorage`

Tested on Chrome, Firefox, Edge, and Safari.

---

## License

© 2026 NathanCodexx Technologies™. All rights reserved.
