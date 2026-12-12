# BADGER — Personal Finance Management Desktop App

**BADGER** (`com.badger.finance`) is a local-first, multi-user desktop application for personal finance management, project-based expense tracking, and multi-year financial analytics. Built with **Electron 34**, **React 19**, **Express 5**, and **SQLite (WAL mode)**, with **Google Drive** synchronization support.

---

## System Architecture

BADGER runs as a self-contained desktop application without requiring an external Node.js installation. The Electron main process spawns the local Express API server using its embedded Node runtime (`ELECTRON_RUN_AS_NODE=1`) and serves the compiled React/Vite frontend in a sandboxed `BrowserWindow` (`contextIsolation: true`, `nodeIntegration: false`).

```text
+-------------------------------------------------------------------+
|                     Electron Main Process (main.js)               |
|  - Window Lifecycle (1280x850, contextIsolation: true)            |
|  - Spawns Backend via process.execPath (ELECTRON_RUN_AS_NODE=1)   |
|  - Crash & Stderr Logging (Desktop/eroare_badger.txt)             |
+-------------------------------+-----------------------------------+
                                |
          +---------------------+---------------------+
          | loads frontend/dist/index.html            | spawns on :5000
          v                                           v
+-----------------------------+     +-------------------------------+
|  React 19 + Vite 8 Frontend |     |   Express 5 REST API Backend  |
|  - Tailwind CSS v4          |<--->|   - bcryptjs Authentication   |
|  - Axios HTTP Client        |HTTP |   - Dynamic DB Proxy (Vaults) |
|  - Lucide Icons             |     |   - Persistent Undo / Redo    |
+-----------------------------+     |   - Google Drive OAuth2 Sync  |
                                    +---------------+---------------+
                                                    |
                             +----------------------+----------------------+
                             |                                             |
                             v                                             v
                 +-----------------------+                 +-------------------------------+
                 |   auth.db (SQLite)    |                 | vaults/financiar_user_<id>.db |
                 |   - users table       |                 | - proiecte                    |
                 |   - WAL journal mode  |                 | - venituri & cheltuieli       |
                 +-----------------------+                 | - history_actions (Undo/Redo) |
                                                           +-------------------------------+
```

---

## Core Engineering Highlights

- **Isolated Multi-User Vault Architecture:** Authentication is handled in a central `auth.db` database (`bcryptjs` password hashing), while each user's financial data lives in a dedicated, isolated SQLite file (`vaults/financiar_user_<id>.db`). A dynamic `dbProxy` in `backend/database.js` handles hot-switching (`switchUserDb`) and cleanly closes active connections on logout.
- **Persistent Undo / Redo Engine:** Mutations across projects, income, and expenses are logged in a `history_actions` table storing serialized `data_before` and `data_after` snapshots, enabling stateful multi-step Undo and Redo operations via `/api/history/undo` and `/api/history/redo`.
- **SQLite WAL Mode & Custom Async Wrapper:** All SQLite connections run with `PRAGMA journal_mode = WAL` for improved concurrency and crash resilience, wrapped in a custom Promise-based abstraction (`wrapDatabase`).
- **Project-Linked Expense Tracking & Analytics:** Supports categorizing expenses under dedicated projects (with `ON DELETE CASCADE` referential integrity), real-time totals, chart datasets, and multi-year financial comparisons.
- **Google Drive Sync:** Includes OAuth2 authentication (`backend/auth.js`) and Google Drive API integration (`backend/driveSync.js`) for cloud backup and synchronization.
- **Zero-Dependency Windows Installer:** Packaged via `electron-builder` into a customizable NSIS installer (`BADGER.Setup.1.0.2.exe`), automatically excluding local `.db`, `.db-wal`, `.db-shm`, and `vaults/` files from the distribution bundle.

---

## Tech Stack

| Layer | Technologies & Versions |
| :--- | :--- |
| **Desktop Shell** | Electron `^34.3.0`, Electron Builder `^25.1.8` (NSIS) |
| **Frontend** | React `^19.2.8`, Vite `^8.2.2`, Tailwind CSS `^4.3.3`, Axios `^1.20.0`, Lucide React |
| **Backend** | Node.js, Express `^5.2.1`, CORS, dotenv |
| **Database** | SQLite (`sqlite3` / `better-sqlite3`), WAL journal mode |
| **Security & Cloud** | `bcryptjs` `^3.0.3`, Google APIs (`googleapis` `^178.0.0`, OAuth2) |

---

## Database Schema

### Central Authentication (`auth.db`)
- **`users`**: `id`, `username` (UNIQUE), `email` (UNIQUE), `password_hash`, `created_at`

### Per-User Financial Vault (`vaults/financiar_user_<id>.db`)
- **`proiecte`**: `id`, `nume` (UNIQUE), `created_at`, `updated_at`
- **`venituri`**: `id`, `an`, `luna`, `suma`, `tip_venit`, `descriere`, `timestamp`
- **`cheltuieli`**: `id`, `an`, `luna`, `suma`, `tip_cheltuiala`, `descriere`, `proiect_id` (FK -> `proiecte.id ON DELETE CASCADE`), `timestamp`
- **`history_actions`**: `id`, `action_type`, `categorie`, `record_id`, `data_before`, `data_after`, `is_undone`, `undone_at`, `timestamp`

---

## REST API Reference (`http://localhost:5000`)

| Domain | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/register` | Register a new user and initialize vault |
| **Auth** | `POST` | `/api/auth/login` | Authenticate user and mount user SQLite vault |
| **Auth** | `POST` | `/api/auth/reset-password` | Reset user password |
| **Auth** | `POST` | `/api/auth/logout` | Close active user vault and end session |
| **Auth** | `GET` | `/api/auth/me` | Retrieve current authenticated user |
| **Projects** | `GET` / `POST` | `/api/proiecte` | List all projects / create a new project |
| **Projects** | `PUT` / `DELETE` | `/api/proiecte/:id` | Update or delete a project (cascades expenses) |
| **Projects** | `GET` | `/api/proiecte/:id/inregistrari` | Fetch all financial records linked to a project |
| **Income** | `POST` | `/api/venituri` | Create an income entry |
| **Income** | `PUT` / `DELETE` | `/api/venituri/:id` | Update or delete an income entry |
| **Expenses** | `POST` | `/api/cheltuieli` | Create an expense entry |
| **Expenses** | `PUT` / `DELETE` | `/api/cheltuieli/:id` | Update or delete an expense entry |
| **Analytics** | `POST` | `/api/calcul-total` | Compute aggregated financial totals |
| **Analytics** | `POST` | `/api/analiza-grafic` | Generate chart-ready analytics data |
| **Analytics** | `POST` | `/api/analiza-multianuala` | Compute multi-year financial comparison |
| **Analytics** | `GET` | `/api/ani-disponibili` | List available years in the active vault |
| **Analytics** | `GET` | `/api/inregistrari-recente` | Fetch recent income and expense transactions |
| **History** | `GET` | `/api/history/status` | Check Undo/Redo stack availability |
| **History** | `POST` | `/api/history/undo` | Revert the last recorded action |
| **History** | `POST` | `/api/history/redo` | Re-apply the last undone action |

---

## Project Structure

```text
tracker-financiar/
├── main.js                   # Electron entry point, process spawning & error logging
├── package.json              # Root scripts & Electron Builder (NSIS) config
├── backend/
│   ├── server.js             # Express 5 API server & route handlers
│   ├── database.js           # SQLite async wrapper, auth.db & per-user vault proxy
│   ├── auth.js               # Google OAuth2 client setup
│   ├── driveSync.js          # Google Drive backup & synchronization logic
│   └── package.json          # Backend dependencies
└── frontend/
    ├── index.html            # SPA entry point
    ├── vite.config.js        # Vite 8 + Tailwind CSS v4 config
    └── src/
        ├── main.jsx          # React 19 root mount
        ├── App.jsx           # Core UI, state management & API integration
        └── App.css           # Custom styling
```

---

## Download & Installation (Windows)

Download the pre-built Windows NSIS installer (`BADGER.Setup.1.0.2.exe`) from the [Releases](https://github.com/razvanlazar2108/tracker-financiar/releases) page and run it. All user data (`auth.db` and `vaults/`) is stored automatically inside `%APPDATA%/badger-finance`.

---

## Development & Build

### Prerequisites
- **Node.js** v18+
- *(Optional)* Google Cloud OAuth2 credentials placed at `backend/oauth_credentials.json` for Google Drive sync.

### Run Locally
```bash
# 1. Clone the repository
git clone https://github.com/razvanlazar2108/tracker-financiar.git
cd tracker-financiar

# 2. Install dependencies
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..

# 3. Build frontend bundle & launch Electron
npm run build:frontend
npm start
```

### Build Windows Installer (NSIS)
```bash
npm run dist
```
Output installer is generated in `build-output/`.
