# Twende Web App

Office web application for Twende, built with React, Vite, Tailwind CSS, and TanStack Query.

## Requirements

- Node.js 18+
- Running Twende backend API (default `https://twende-bn.onrender.com`)

## Setup

```powershell
cd frontend
npm install
```

Create `.env` from `.env.example` if you need to override the API base URL:

```env
VITE_API_URL=https://twende-bn.onrender.com
```

## Scripts

- `npm run dev` - Start the Vite development server at `http://localhost:5173`
- `npm run build` - Build the production bundle into `dist/`
- `npm run preview` - Preview the production build locally
- `npm run lint` - Run ESLint across the project

## Key Areas

- **Operate**: Dashboard, Availability Board, Bookings, Active Rentals, Returns Due, and Trips
- **Manage**: Fleet (including CSV import/export), Customers, Drivers, Maintenance, Damage and Insurance Claims, and Rates
- **Money and Insight**: Invoices (with split billing), Payments, Deposits, Approvals, Reports (CSV/PDF), and Ask Your Fleet
- **Company Settings**: Profile and Tax, Business Policies, Contract Templates, Subscription and Usage, Branches, Users, and Role Permissions
