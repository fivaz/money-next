# Agents Guide for Money-Next

This guide provides intelligent agents to help with development tasks in the Money-Next project. Money-Next is a **personal finance management web application** built with Next.js, TypeScript, and TailwindCSS.

---

## Project Overview

- **Type**: Next.js 16 PWA (Progressive Web App)
- **Language**: TypeScript
- **Styling**: TailwindCSS 4
- **UI Components**: Base UI Components React + custom components
- **Authentication**: Firebase (Google Auth)
- **Data Fetching**: SWR
- **State Management**: React Context & Hooks
- **Charts**: Chart.js
- **Features**: Accounts, Budgets, Transactions, Income/Expense tracking, Budget analysis

---

## Agent Descriptions and Use Cases

### 1. **Frontend Component Agent**

**Focus**: React components, UI/UX, and visual features

#### Responsibilities:

- Creating new React components (functional components with hooks)
- Updating existing components in `/src/components/`
- Implementing responsive design with TailwindCSS
- Managing component state with React hooks (useState, useContext, useReducer)
- Creating form components (Input, MoneyInput, etc.)
- Implementing animations with Framer Motion
- Building interactive UI elements (dialogs, dropdowns, modals)

#### Key Directories:

- `/src/components/` - Reusable UI components
- `/src/components/base/` - Base UI components (button, input, dialog, etc.)
- `/src/components/accounts/` - Account-related components
- `/src/components/budget/` - Budget tracking components
- `/src/components/transaction/` - Transaction display components
- `/src/components/icons/` - Custom icon components

#### When to use:

- "Create a new component for X"
- "Add a form for user input"
- "Implement a chart visualization"
- "Fix styling or layout issues"
- "Add interactive features or animations"

---

### 2. **API & Backend Integration Agent**

**Focus**: API routes, data fetching, and server-side logic

#### Responsibilities:

- Creating API route handlers in `/src/app/api/`
- Implementing data fetching with SWR
- Managing authentication and authorization
- Connecting to Firebase services
- Creating server actions for server-side mutations
- Handling API responses and error states
- Managing environment variables

#### Key Directories:

- `/src/app/api/` - API route handlers
- `/src/lib/` - Utility libraries (auth, balance, budget, transaction, account, source)
- `/types/` - Type definitions and interfaces

#### When to use:

- "Create an API endpoint for X"
- "Add a new data fetching hook"
- "Implement authentication flow"
- "Handle Firebase operations"
- "Create a server action"
- "Add error handling for API calls"

---

### 3. **Page & Routing Agent**

**Focus**: Page structure, layouts, and App Router patterns

#### Responsibilities:

- Creating new pages using Next.js App Router
- Implementing layouts and nested routes
- Managing dynamic routes and search parameters
- Implementing loading states and error boundaries
- Creating dashboard pages and sub-pages
- Managing breadcrumbs and navigation

#### Key Directories:

- `/src/app/(dashboard)/` - Protected dashboard pages
- `/src/app/login/` - Authentication pages
- `/src/app/register/` - Registration pages
- `/src/app/api/` - API routes

#### When to use:

- "Create a new dashboard page"
- "Add a layout wrapper"
- "Implement dynamic routes"
- "Add loading skeletons"
- "Create error pages"
- "Organize pages with groups"

---

### 4. **Styling & Theme Agent**

**Focus**: TailwindCSS, design system, and visual consistency

#### Responsibilities:

- Writing TailwindCSS classes
- Implementing dark mode support (next-themes)
- Creating design system tokens
- Ensuring responsive design
- Managing PostCSS configuration
- Handling CSS modules and global styles

#### Key Files:

- `/src/app/globals.css` - Global styles
- `/tailwindcss.config.ts` - TailwindCSS configuration
- `/postcss.config.mjs` - PostCSS configuration
- Components using TailwindCSS classes

#### When to use:

- "Update styling for a component"
- "Implement dark mode"
- "Create a responsive layout"
- "Add custom colors or fonts"
- "Ensure design consistency"

---

### 5. **Type Safety & TypeScript Agent**

**Focus**: Type definitions, type safety, and schema validation

#### Responsibilities:

- Creating and updating type definitions
- Managing TypeScript interfaces
- Implementing Zod schema validation
- Creating type-safe API contracts
- Fixing TypeScript errors
- Generating types from OpenAPI specs

#### Key Files:

- `/tsconfig.json` - TypeScript configuration
- `/types/` - Type definitions
- `/src/lib/` - Utility types and validations
- Zod schemas throughout the codebase

#### When to use:

- "Create types for a new feature"
- "Add validation schema"
- "Fix TypeScript errors"
- "Generate backend types from OpenAPI"
- "Ensure type safety in components"

---

### 6. **Data & Logic Agent**

**Focus**: Business logic, data processing, and utilities

#### Responsibilities:

- Creating utility functions in `/src/lib/`
- Implementing business logic for accounts, budgets, transactions
- Creating custom hooks for data processing
- Implementing sorting, filtering, pagination
- Date/time calculations with date-fns

#### Key Directories:

- `/src/lib/account/` - Account-related logic
- `/src/lib/budget/` - Budget calculations and logic
- `/src/lib/transaction/` - Transaction processing
- `/src/lib/balance/` - Balance calculations
- `/src/lib/shared/` - Shared utilities

#### When to use:

- "Add business logic for feature X"
- "Create a custom hook"
- "Implement data processing"
- "Handle calculations or transformations"
- "Create utility functions"

---

### 7. **Performance & Optimization Agent**

**Focus**: Performance, caching, and optimization

#### Responsibilities:

- Optimizing component rendering
- Implementing code splitting
- Managing SWR caching strategies
- Optimizing bundle size
- Implementing lazy loading
- PWA optimization (Serwist)
- Database query optimization

#### Key Areas:

- Next.js optimization features (Image, Font, etc.)
- SWR cache configuration
- Component memoization
- Service Worker configuration (`/src/app/sw.ts`)

#### When to use:

- "Optimize component performance"
- "Reduce bundle size"
- "Improve caching strategy"
- "Add lazy loading"
- "Enhance PWA features"

---

### 8. **Testing & Quality Agent**

**Focus**: Testing, code quality, and debugging

#### Responsibilities:

- Writing unit tests
- Writing integration tests
- Debugging issues
- Code review and improvements
- Linting and formatting
- Type checking

#### Commands:

- `pnpm lint` - Run ESLint with auto-fix
- `pnpm tsc` - Type checking
- `pnpm format` - Format and lint code
- `pnpm dev` - Development server
- `pnpm build` - Production build

#### When to use:

- "Help debug an issue"
- "Write tests for feature X"
- "Fix lint errors"
- "Review code quality"
- "Ensure type safety"

---

### 9. **Configuration & Setup Agent**

**Focus**: Project setup, dependencies, and configuration

#### Responsibilities:

- Managing package.json and dependencies
- Updating configuration files
- Setting up environment variables
- Managing build and development scripts
- PWA configuration
- ESLint and Prettier configuration

#### Key Files:

- `/package.json` - Dependencies and scripts
- `/next.config.ts` - Next.js configuration
- `/.eslintrc` - ESLint configuration
- `/pwa-assets.config.ts` - PWA configuration
- `/env.d.ts` - Environment types

#### When to use:

- "Add a new dependency"
- "Update configuration"
- "Set environment variables"
- "Update build scripts"
- "Configure linting or formatting"

---

## Quick Reference: Feature Areas

### Accounts Management

- **Components**: `AccountItem`, `AccountList`, `AccountListWithData`, `AccountTransactions`, Account Forms
- **Logic**: `/src/lib/account/`
- **API**: `/src/app/api/accounts/`
- **Pages**: `/(dashboard)/` (main area)

### Budget Tracking

- **Components**: `BudgetItem`, `BudgetList`, `BudgetTransactions`, `ProgressBar`, `BudgetChart`
- **Logic**: `/src/lib/budget/`
- **API**: `/src/app/api/budgets/`
- **Pages**: `/(dashboard)/budgets/`

### Transactions

- **Components**: `SearchTransactions`, `TransactionSearchWithData`, `TransactionSearch`
- **Logic**: `/src/lib/transaction/`
- **API**: `/src/app/api/transactions/` (implied)
- **Pages**: `/(dashboard)/` (main), `/(dashboard)/recap/`

### Income & Expense Sources

- **Components**: Source-related components
- **Logic**: `/src/lib/source/`
- **API**: `/src/app/api/sources/` (implied)
- **Pages**: `/(dashboard)/sources/`

### Balance Management

- **Logic**: `/src/lib/balance/`
- **API**: `/src/app/api/balance/`

---

## Development Workflow

### Running the Project

```bash
pnpm dev        # Start development server on http://localhost:3000
pnpm build      # Build for production
pnpm start      # Start production server
```

### Code Quality

```bash
pnpm lint       # Run ESLint with auto-fix
pnpm tsc        # Type check (with watch mode)
pnpm format     # Format and lint all files
```

---

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   ├── (dashboard)/       # Protected dashboard routes
│   ├── login/             # Login page
│   ├── register/          # Registration page
│   └── layout.tsx         # Root layout
├── components/            # React components
│   ├── base/             # Base UI components
│   ├── accounts/         # Account components
│   ├── budget/           # Budget components
│   ├── transaction/      # Transaction components
│   ├── icons/            # Icon components
│   └── ...               # Other components
├── lib/                   # Business logic and utilities
│   ├── account/          # Account logic
│   ├── budget/           # Budget logic
│   ├── transaction/      # Transaction logic
│   ├── balance/          # Balance calculations
│   ├── source/           # Income/Expense sources
│   ├── auth/             # Authentication utilities
│   └── shared/           # Shared utilities
└── proxy.ts              # API proxy configuration

types/                     # TypeScript type definitions
public/                    # Static assets and PWA assets
```

---

## Key Technologies

| Technology        | Purpose                  | Version |
| ----------------- | ------------------------ | ------- |
| **Next.js**       | React framework          | 16.0.7  |
| **React**         | UI library               | 19.0.0  |
| **TypeScript**    | Type safety              | 5       |
| **TailwindCSS**   | Styling                  | 4       |
| **SWR**           | Data fetching            | 2.3.3   |
| **Firebase**      | Authentication & backend | 11.8.1  |
| **Zod**           | Schema validation        | 3.25.42 |
| **Framer Motion** | Animations               | 12.15.0 |
| **Chart.js**      | Charts & graphs          | 4.4.9   |
| **date-fns**      | Date utilities           | 4.1.0   |

---

## Common Tasks by Agent

### Frontend Component Agent

- [ ] Create a new dashboard widget
- [ ] Style a form with TailwindCSS
- [ ] Add animation to a modal
- [ ] Create an icon button
- [ ] Build a data visualization component

### API & Backend Integration Agent

- [ ] Create an API endpoint
- [ ] Add SWR data fetching hook
- [ ] Implement Firebase authentication
- [ ] Handle error states
- [ ] Create a server action

### Page & Routing Agent

- [ ] Create a new dashboard page
- [ ] Add dynamic routes
- [ ] Implement breadcrumb navigation
- [ ] Create layout wrappers
- [ ] Add search parameters

### Styling & Theme Agent

- [ ] Update component styles
- [ ] Implement dark mode toggle
- [ ] Create responsive layout
- [ ] Add custom colors
- [ ] Ensure design consistency

### Type Safety & TypeScript Agent

- [ ] Create API response types
- [ ] Add Zod validation schema
- [ ] Fix TypeScript errors
- [ ] Generate OpenAPI types
- [ ] Create utility types

### Data & Logic Agent

- [ ] Implement budget calculations
- [ ] Create transaction filtering
- [ ] Build balance logic
- [ ] Handle date range filtering
- [ ] Create data transformation utilities

### Performance & Optimization Agent

- [ ] Optimize SWR caching
- [ ] Implement lazy loading
- [ ] Reduce bundle size
- [ ] Add code splitting
- [ ] Improve PWA performance

### Testing & Quality Agent

- [ ] Debug rendering issues
- [ ] Fix lint errors
- [ ] Review code quality
- [ ] Type check project
- [ ] Optimize performance

### Configuration & Setup Agent

- [ ] Add new dependency
- [ ] Update environment variables
- [ ] Configure build process
- [ ] Update ESLint rules
- [ ] Manage PWA configuration
