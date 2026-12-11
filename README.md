# TIME BANK — *Every Hour Has Value*

> **Innovation & Design Thinking (IDT) Interactive Prototype**  
> A community-based skill and service exchange platform built on a transparent, non-monetary time-credit economy where **1 hour of verified service = 1.0 time credit**.

---

## Overview

Many students, retirees, and community members have valuable skills to share—tutoring, programming, design, language practice, or everyday assistance—yet cannot afford paid services when they need help themselves.

**TIME BANK** replaces money with time:
- **1 hour (60 min) of verified service = 1.0 time credit** (`30 min = 0.5 cr`, `90 min = 1.5 cr`)
- **Circular Exchange Model:** Credits earned by helping one member can be spent with *any* other member in the community—no direct 1-to-1 barter required.
- **Two-Sided Completion:** Credits move **only** after both the provider marks the session delivered and the receiver confirms receipt.
- **Append-Only Ledger:** Every credit movement is recorded with idempotency protection so an exchange can never double-credit or double-debit.

---

## Key Features

### Member Experience
- **Landing & IDT Guide (`/`, `/about`):** Explains the 1-hour / 1-credit model, circular exchange flow, credit fairness policy, transparent Trust indicators, and Design Thinking framing (Problem, POV, HMW, Empathize interview template).
- **Prototype Auth & 3-Step Onboarding (`/login`, `/register`, `/onboarding`):** Validated registration, login, and guided setup for bio, preferred mode, skills offered/wanted, and availability, plus a **Quick Demo Accounts** chooser.
- **Overview Dashboard (`/overview`):** Live KPI cards (*Available Credits*, *Hours Contributed*, *Exchanges Completed*, *Active Exchanges*), Recharts monthly credit trend, upcoming session card, pending attention items, rule-based recommendations, and recent ledger entries.
- **Service Marketplace (`/marketplace`, `/marketplace/:listingId`):** Search by title/skill/provider, 1-click category pills across 8 categories, mode & duration filters, sorting, provider trust indicators, reviews, and validated exchange request submission.
- **My Services (`/services`):** Create, edit, pause/activate, and delete service listings (blocks deletion if exchange history exists to preserve audit integrity).
- **My Exchanges (`/exchanges`):** Controlled state machine (`REQUESTED → ACCEPTED/SCHEDULED → IN_PROGRESS → AWAITING_CONFIRMATION → COMPLETED`, plus `REJECTED`, `CANCELLED`, `DISPUTED`), visual 5-step progress timeline, two-sided confirmation, rescheduling, dispute reporting, and post-completion reviews.
- **Time Wallet (`/wallet`):** Balance reconciled strictly from the append-only transaction ledger, category filters, transaction detail modal, and CSV export.
- **Community & Donations (`/community`):** Circular exchange visual flow, community initiatives with progress tracking, validated credit donations, and member directory.
- **Reports & Analytics (`/reports`):** Personal vs. Community analytics toggle, Recharts category distribution chart, and CSV export.
- **Settings (`/settings`):** Profile editing and **Reset Demo Data** with confirmation dialog.

### Community Admin Oversight (`/admin`)
- Role-gated admin view (`Neha Verma`) featuring:
  - **Disputes & Reports:** Inspect reported exchange issues, update status, and record admin notes.
  - **Member Management:** Search members and suspend/reactivate accounts.
  - **Listing Moderation:** Pause or restore listings with an audit reason.
  - **Credit Ledger & Audit Log:** Searchable ledger plus traceable admin credit adjustments requiring an explicit audit reason.

---

## Architecture & Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8 |
| **Styling** | Tailwind CSS v4 (clean Apple-inspired SaaS light design system) |
| **Routing** | React Router v7 |
| **Charts & Icons** | Recharts, Lucide React |
| **State & Persistence** | React Context (`TimeBankContext`) + `localStorage` (`timebank_prototype_state_v1`) |
| **Testing** | Vitest (`25` automated unit & seed-integrity tests) |

### Project Structure

```text
time-bank/
├── src/
│   ├── components/
│   │   ├── layout/          # AppLayout, Sidebar, Topbar (Demo Switcher & Notifications), Brand
│   │   └── ui/              # Button, Card, Badge, Field, Modal, Feedback, Stars, Avatar, StatCard, ExchangeTimeline
│   ├── context/             # TimeBankContext (single source of truth), ToastContext
│   ├── data/                # seed.ts (deterministic 10-user dataset), seed.test.ts
│   ├── domain/              # credits.ts (pure credit math, state machine, validation), credits.test.ts
│   ├── pages/               # 16 complete route views
│   ├── types/               # domain.ts TypeScript interfaces
│   └── utils/               # format.ts (dates, initials, CSV export)
├── .env.example
├── index.html
├── package.json
└── vite.config.ts
```

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm

### Install & Run Locally

```bash
git clone https://github.com/YUVA-2329/TIME-BANK.git
cd TIME-BANK
npm install
npm run dev
```

Open the local URL printed by Vite (default: `http://localhost:5173`).

### Build & Test

```bash
npm run typecheck   # Strict TypeScript check
npm test            # Run all 25 Vitest business logic & seed integrity tests
npm run build       # Typecheck + Vite production build
```

---

## Demo Mode & Walkthrough

All seeded accounts use password `demo` and can be switched anytime from the **Demo Mode** selector in the top bar:

| Account | Email | Role |
| :--- | :--- | :--- |
| **Ananya Rao** | `ananya@timebank.demo` | Member / Provider (Math & Physics) |
| **Rahul Mehta** | `rahul@timebank.demo` | Member / Receiver (CS Student) |
| **Meera Nair** | `meera@timebank.demo` | Member / Provider (Design) |
| **Neha Verma** | `admin@timebank.demo` | Community Admin (Oversight) |

### Suggested Live Demonstration Flow
1. Sign in as **Rahul Mehta** on `/login`.
2. Browse **Marketplace** (`/marketplace`), search `Mathematics`, and request a **60-minute (1.0 cr)** session from Ananya. Notice Rahul's wallet balance remains unchanged.
3. Switch to **Ananya Rao** via the top-bar **Demo Mode** switcher.
4. Go to **My Exchanges → Incoming**, click **Accept & Schedule**, then **Mark Service Delivered**.
5. Switch back to **Rahul Mehta**, go to **My Exchanges → Awaiting Confirmation**, and click **Confirm Service Received (1.0 cr)**. Leave a review.
6. Open **Time Wallet** (`/wallet`) to verify the reconciled ledger entries, and **Community** (`/community`) to donate credits.
7. Switch to **Neha Verma** (`/admin`) to inspect disputes and the audit log.
8. Use **Settings → Reset Demo Data** anytime to restore the initial state.

---

## Prototype Scope & Limitations

- **Local Persistence:** Data is stored in browser `localStorage` rather than a remote database.
- **Prototype Authentication:** The demo account switcher and local login are for demonstration purposes only, not production security.
- **Rule-Based Matching:** Marketplace recommendations use deterministic matching (wanted skills + preferred mode + provider rating), not an AI/ML model.
- **Non-Monetary:** Time credits have no cash or withdrawal value.

---

## License

Built as an academic Innovation & Design Thinking (IDT) prototype.
