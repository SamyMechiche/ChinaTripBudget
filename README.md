<img width="1090" height="892" alt="image" src="https://github.com/user-attachments/assets/d5cdd4c9-7484-40eb-86ef-8348ca544c79" />

## China Trip Budgeting App

A mobile‑first web app to track your budget for a long study trip in China (Feb–Aug 2026).  
Everything runs in the browser and is stored locally on your device (via `localStorage`).

### Main ideas

- **Plan in EUR, spend in RMB**:  
  - Set a total trip budget in **euros (€)**.  
  - The app fetches the latest **EUR → RMB** exchange rate (with a safe default if offline).  
  - All spending is entered in **RMB (¥)** and converted back to EUR for budget tracking.

- **Daily expenses**:  
  - Add expenses with **amount (RMB)**, **category**, **date**, and **optional note**.  
  - Each expense is automatically converted to **EUR**, deducted from your EUR budget, and shown in both currencies.

- **Goals for trips and plans**:  
  - Create saving/spending goals (e.g. “Weekend in Shanghai”) with a **target RMB budget**.  
  - Assign expenses to a goal from the expense form.  
  - Each goal shows **total spent / target**, a **progress bar**, and:
    - If it reaches **100%+**, you can **complete & remove** the goal, or  
    - **Update the budget** to a new value if your plans change.

- **Insights (mini charts)**:  
  - **By category (all time)**: small bar chart of total RMB spent per category.  
  - **Last 7 days**: bar chart of RMB spent per day, to see recent trends.

- **History, filters, export**:  
  - Full expense list with filters by **category** and sorting by **date** or **amount**.  
  - Shows **total spent** and **remaining budget** in both EUR and RMB.  
  - Export all expenses (with goals and notes) as a **PDF** summary.

- **Persistence & privacy**:  
  - All data (budget, expenses, goals) is stored in **localStorage** in your browser.  
  - No backend, no accounts; data lives only on your device.

### Tech stack

- **HTML/CSS/JavaScript** only (no framework).
- Styling is mobile‑first and responsive, optimized for phone use.
- **`localStorage`** for persistence.
- **Exchange rate API**: `https://api.exchangerate.host` (EUR → CNY).
- **PDF export** via `jsPDF` (loaded from a CDN).

### Project structure

- `index.html` – main page markup and layout.
- `style.css` – mobile‑first styling, dark theme, cards, charts, and goal UI.
- `script.js` – all app logic: budget, currency conversion, expenses, goals, charts, persistence, and export.

### How to run locally

1. Make sure the three files (`index.html`, `style.css`, `script.js`) are in the same folder.  
2. Open `index.html` in a browser (double‑click it or drag into a tab).  
3. For best results on mobile:
   - Either open it directly on your phone (served from a simple local server), or  
   - Open in desktop Chrome and turn on **Device Toolbar** in DevTools to simulate your phone.

No build step or dependencies are required.

### Typical workflow during your trip

1. **Set your total EUR budget** at the top and optionally refresh the EUR→RMB rate.  
2. **Create goals** for upcoming trips (cities, events) with target RMB budgets.  
3. **Log expenses in RMB** as they happen, tagging them to a goal when relevant.  
4. Use the **history + charts** to see where money goes and whether you’re ahead or behind your plan.  
5. When a trip goal is used up, **complete/remove** it or **raise the budget** if you extend the trip.  
6. Occasionally **export a PDF** to keep a snapshot of your spending over the 6‑month stay.


