# TeamUp — Student Collaboration & Team Formation Platform

**Primary SDG:** SDG 4 — Quality Education (Target 4.4)  
**Supporting SDG:** SDG 17 — Partnerships for the Goals (Target 17.17)

TeamUp is a three-tier full-stack web application built with **React + TypeScript + Tailwind CSS / CSS**, **Node.js + Express + TypeScript + Socket.IO**, and **MySQL (`mysql2`)**.

## Project Structure

- `db/`
  - `db/schema.sql` — MySQL DDL for all 15 normalized tables (`colleges`, `users`, `student_profiles`, `skills`, `student_skills`, `events`, `teams`, `team_members`, `team_requirements`, `applications`, `messages`, `notifications`, `feedback`, `announcements`, `reports`).
  - `db/seed.sql` — Seed dataset for KLE Technological University and partner campuses (`Password123!` for all demo accounts).
- `backend/` — Node.js + Express REST API, JWT + bcryptjs auth, explainable teammate recommendation engine, Socket.IO real-time team chat & notifications, and Vitest + Supertest tests.
- `frontend/` — Vite + React + TypeScript + JavaScript + HTML + Tailwind/Custom CSS frontend.

## Setup & Running Locally

1. **Configure MySQL**
   - Ensure your MySQL Server is running on `localhost:3306`.
   - Update `backend/.env` if your MySQL username/password differs from `root` / empty password.
   - Initialize schema and seed data:
     ```bash
     npm run db:init
     ```
     *(Or run `db/schema.sql` and `db/seed.sql` directly in MySQL Workbench / CLI.)*

2. **Install Dependencies** (already installed if built in this workspace):
   ```bash
   npm run install:all
   ```

3. **Run Development Servers** (Backend on `:5000`, Frontend on `:5173`):
   ```bash
   npm run dev
   ```

4. **Build & Test**:
   ```bash
   npm run build
   npm test
   ```

## Demo Accounts (`Password123!`)
- **Team Leader:** `supreeth@kletech.ac.in`
- **Student:** `vijay@kletech.ac.in`
- **Student:** `ananya@kletech.ac.in`
- **Cross-College Student:** `rohan@sdmcet.ac.in`
- **College Admin:** `collegeadmin@kletech.ac.in`
- **Platform Admin:** `admin@teamup.edu`
