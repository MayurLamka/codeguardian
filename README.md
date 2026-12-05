# 🛡️ CodeGuardian

### AI-Powered GitHub Code Reviewer

CodeGuardian is an AI-powered code review platform that helps developers improve code quality by automatically analyzing GitHub Pull Requests.

It aims to identify potential bugs, security vulnerabilities, and code quality issues while providing intelligent suggestions to help developers write cleaner, safer, and more maintainable code.

---

## ✨ Key Features

- **GitHub Integration:** Connect your GitHub account and access repositories through a GitHub App.
- **Automated Code Review:** Analyze code changes in GitHub Pull Requests.
- **AI-Powered Suggestions:** Generate intelligent code review recommendations.
- **Bug Detection:** Identify potential bugs and problematic code patterns.
- **Security Analysis:** Detect potential security vulnerabilities.
- **Code Quality Analysis:** Highlight code quality and maintainability issues.
- **Review History:** Maintain a history of previous code reviews.
- **Repository Management:** View and manage connected GitHub repositories.

*Note: Features are being developed progressively. Not all features are currently implemented.*

---

## 🛠️ Tech Stack

### Frontend
- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- React Router
- Zustand
- Axios
- React Hook Form
- Zod

### Backend
- Node.js
- Express.js
- TypeScript
- PostgreSQL
- Prisma ORM
- JSON Web Tokens (JWT)

### Integrations & Planned Technologies
- GitHub Apps API
- OpenAI API
- BullMQ
- Redis
- Semgrep
- Docker

---

## 📁 Project Structure

```text
CodeGuardian/
│
├── apps/
│   ├── backend/
│   │   ├── prisma/
│   │   ├── src/
│   │   └── package.json
│   │
│   └── frontend/
│       ├── public/
│       ├── src/
│       └── package.json
│
├── .gitignore
└── README.md
```

---

## ⚙️ Getting Started

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/MayurLamka/codeguardian.git
```

```bash
cd CodeGuardian
```

### 2. Backend Setup

```bash
cd apps/backend
npm install
```

Create a `.env` file using the `.env.example` file as a reference.

Configure your environment variables, including your PostgreSQL database connection and authentication secrets.

Run Prisma migrations using the project's configured Prisma CLI and migration workflow.

Start the backend using the development script defined in `package.json`.

### 3. Frontend Setup

Open another terminal:

```bash
cd apps/frontend
npm install
```

Create a `.env` file using the frontend `.env.example` file as a reference, if provided.

Configure the backend API URL.

Start the frontend using:

```bash
npm run dev
```

---

## 🔐 Environment Variables

Environment variables are required for database access, authentication, and external integrations.

Examples include:

- Database connection URL
- JWT authentication secret
- GitHub App ID
- GitHub App private key
- GitHub App slug
- GitHub state secret
- OpenAI API key (when AI integration is implemented)

Never commit actual credentials, API keys, private keys, or `.env` files to GitHub.

---

## 🗺️ Development Roadmap

-  Backend initialization
-  PostgreSQL database integration
-  Prisma ORM configuration
-  User registration and login APIs
-  GitHub App authentication integration
-  GitHub installation management
-  Frontend initialization
-  Authentication UI
-  Protected dashboard
-  Dashboard navigation
-  Repository listing and management
-  Pull Request integration
-  Automated code analysis
-  Static analysis using Semgrep
-  AI-powered code review using OpenAI
-  Background job processing using BullMQ and Redis
-  Review history and detailed reports
-  Docker-based deployment

---

## 🎯 Project Objective

The goal of CodeGuardian is to simplify the code review process by combining automated static analysis with AI-powered insights.

It aims to help developers identify issues earlier, improve software quality, and make the Pull Request review process more efficient.

---

## 👨‍💻 Author

**Mayur Lamka**

- GitHub: [Your GitHub Profile](https://github.com/MayurLamka)
- LinkedIn: [Mayur Lamka](https://linkedin.com/in/mayur-lamka/)

---

## 📄 License

This project is currently under development. License information will be added later.