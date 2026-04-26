# BI Project — Jollibee POS System

A web-based Point of Sale (POS) system for Jollibee EDSA Kamias. The system manages product ordering, receipts, inventory, employee accounts, role-based access, sales records, and basic store settings.

## Overview

This project is built for a local/store POS workflow. It uses a React + Vite frontend and Supabase as the backend database. The system uses a custom employee login flow through the `employee_accounts` table instead of relying fully on Supabase Auth users.

## Features

### POS / Ordering

- Display active products from the database
- Add products to cart
- Prevent inactive or out-of-stock products from being added
- Static cart/order panel while product list scrolls
- Cash, GCash, Card, and Maya payment options
- Receipt saving
- Automatic stock update after checkout
- Receipt item recording
- Daily sales recording
- Stock movement tracking

### Inventory

- Product list management
- Category support
- Stock quantity tracking
- Product active/inactive status
- Inactive or zero-stock products can still be shown but cannot be selected in POS

### Employees

- Employee list
- Employee account creation
- Role assignment
- Active/inactive employee status
- Deactivated employees are hidden from active views
- Password update support through custom password hashing
- Sales by employee summary

### Role-Based Access

The navigation changes depending on the logged-in employee role.

| Role | Access |
|---|---|
| Admin | Full access to POS, Customer/Receipts, Inventory, Employees, and Settings |
| Manager | Access to operational pages except restricted employee/admin-only functions |
| Cashier | Limited access for POS and allowed cashier tasks |

### Customer / Receipts

- Receipt history
- Search and filters
- Export options for CSV, DOC, and PDF
- Payment method and cashier filters

### Settings

- Logged-in user profile display
- Business name update
- Password update
- Logout

## Tech Stack

- React
- Vite
- Supabase
- Lucide React icons
- Recharts

## Project Scripts

Install dependencies:

```bash
npm install
```

Run development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Preview production build:

```bash
npm run preview
```

## Project Structure

Recommended structure:

```txt
src/
  components/
    Nav.jsx
  pages/
    Login.jsx
    POS.jsx
    Employee.jsx
    Inventory.jsx
    Customer.jsx
    Settings.jsx
  lib/
    supabaseClient.js
  App.jsx
  main.jsx
```

Depending on your current project, some files may still be directly inside `src/`. The system will still work as long as imports are updated correctly.

## Environment Variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Never commit real Supabase keys to a public repository.

## Database Tables

The system uses these main Supabase tables:

```txt
roles
employees
employee_accounts
products
categories
receipts
receipt_items
daily_sales
stock_movements
```

### Important Table Notes

`employee_accounts` should include:

```txt
id
employee_id
role_id
username
password_hash
access_level
is_active
must_change_password
created_at
```

`products` should include:

```txt
id
category_id
name
price
cost
stock
is_active
created_at
```

`receipts` should include:

```txt
id
receipt_number
employee_id
employee_name
type
payment_method
total
amount_paid
change_amount
payment_reference
created_at
```

## Required Supabase Functions

This project uses database RPC functions for custom login and account management.

### employee_login

Used by `Login.jsx` to check `employee_accounts.username` and `employee_accounts.password_hash`.

### create_employee_with_account

Used by `Employee.jsx` to create an employee profile and employee account.

### update_employee_password

Used by `Settings.jsx` to update the current employee password.

### deactivate_employee

Used by `Employee.jsx` to deactivate employees instead of permanently deleting them.

## Required Extension

Password hashing uses `pgcrypto`.

Run this in Supabase SQL Editor:

```sql
create extension if not exists pgcrypto with schema extensions;
```

## Row-Level Security Notes

Because this project uses a custom employee login instead of Supabase Auth sessions, frontend requests may be treated as `anon` by Supabase.

For development, you may need RLS policies that allow `anon` access to required tables. For a more secure production setup, sensitive actions like checkout, password updates, employee creation, and stock updates should be handled through `security definer` RPC functions.

Recommended rule:

```txt
SELECT = acceptable through frontend policies
INSERT / UPDATE / DELETE = better through RPC functions
```

## Current Login Design

This project intentionally separates Supabase Auth from employee accounts.

```txt
Supabase Auth
- Not the main employee login system
- May only be used for project/admin-level access

employee_accounts
- Main app login system
- Stores username, role, access level, active status, and password hash
```

After a successful custom login, the app stores the employee session locally and uses it to control navigation and page access.

## Development Notes

- Keep one Supabase client instance only to avoid multiple GoTrueClient warnings.
- Do not store plain passwords in the database.
- Use `password_hash` with `extensions.crypt()` and `extensions.gen_salt('bf')`.
- Prefer deactivate over hard delete for employees so old receipts and sales records remain safe.
- Keep receipt and sales records even if an employee is deactivated.
- Tax/VAT is already included in product price, so customer total should equal the listed item price total.

## Suggested Improvements

- Move checkout saving into one secure `save_receipt` RPC function
- Add audit logs for employee actions
- Add pagination for large product and receipt lists
- Add formal validation messages for all forms
- Add backup/export function for database records
- Add print receipt support

## Author / Project

Jollibee EDSA Kamias POS System  
Capstone / Academic Web Application Project
