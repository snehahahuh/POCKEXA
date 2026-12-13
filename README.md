# POCKEXA – Smart Expense Tracker

**Track your expenses. Manage your budget. Build better saving habits.**

POCKEXA is a smart expense tracking web application designed to help users manage their daily finances, monitor spending, and track their savings in one place.

## Features

- **Dashboard:** Get an overview of your financial activity.
- **Expense Management:** Add, view, and delete daily transactions.
- **Monthly Reports:** Monitor monthly spending patterns.
- **My Savings:** Keep track of your savings goals.
- **Budget Management:** Manage your spending budget.
- **User Authentication:** Secure user login and account access using Firebase Authentication.
- **Cloud Database:** Store user-specific financial data using Cloud Firestore.
- **Persistent Data:** Access saved transactions even after refreshing the application.

## Tech Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| TypeScript | Type-safe development |
| Vite | Development and build tool |
| Firebase Authentication | User authentication |
| Cloud Firestore | Cloud database |
| CSS | Application styling |

## Getting Started

Follow these steps to run POCKEXA locally.

### 1. Clone the repository

```bash
git clone https://github.com/snehahahuh/POCKEXA.git
```

### 2. Navigate to the project directory

```bash
cd POCKEXA
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure Firebase

Create a Firebase project and enable:
- Firebase Authentication
- Cloud Firestore

Configure your Firebase web app settings in `src/firebase.ts`.

**Important:** Never upload Firebase Admin credentials or private service account keys. Configure appropriate Firestore Security Rules to protect user data.

### 5. Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal.

## Project Structure

```text
POCKEXA/
├── public/
├── src/
│   ├── assets/
│   ├── App.tsx
│   ├── App.css
│   ├── Auth.tsx
│   ├── Settings.css
│   ├── firebase.ts
│   ├── index.css
│   └── main.tsx
├── .gitignore
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Future Improvements

- Interactive spending analytics
- Enhanced savings goals
- Exportable monthly expense reports
- Improved mobile responsiveness

## Author

**Sneha Shinde**

GitHub: [@snehahahuh](https://github.com/snehahahuh)

## Repository

[POCKEXA – GitHub Repository](https://github.com/snehahahuh/POCKEXA)

## 🌐 Live Demo

[Visit POCKEXA](https://pockexa.vercel.app)

---

*Built with React, TypeScript, and Firebase.*
