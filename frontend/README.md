> Imported source reference. For the team Java integration, use the repository-root README.md and docs/. Cloud deployment instructions below are not part of the local setup.

<h1>Є кому(Ye Komu)</h1>

<p align="right">
  <b>English</b> |
  <a href="README.uk.md">Українська</a>
</p>

[![Telegram Mini App](https://img.shields.io/badge/Platform-Telegram%20Mini%20App-26A5E4?style=flat-square&logo=telegram&logoColor=white)](https://core.telegram.org/bots/webapps)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Backend-Supabase%20Realtime-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg?style=flat-square)](LICENSE)

> **Trusted peer-to-peer household assistance platform connecting remote relatives with verified local helpers for elderly care in Ukraine.**

---

## Overview

Millions of Ukrainian families are separated by distance, leaving elderly parents and relatives living alone while their children reside in other cities or abroad. When a senior needs groceries, pharmacy runs, help with a smartphone, or simple companionship, relatives are forced to rely on unverified local chat groups—creating significant trust and safety risks.

**Є кому** solves this by embedding a structured, transparent care-coordination workflow directly inside **Telegram Mini Apps**, eliminating onboarding friction while enforcing strict safety and financial safeguards.

*Developed for the **kood/Garage48 Empowering Women Ukraine Hackathon** (Zhytomyr, 2026).*

---

## Core Value & Safety Architecture

Trust is the foundational layer of the platform. Every interaction is designed to protect both the elderly recipient and the remote payer:

- **Vetted Helper Network:** Multi-step verification combining government ID checks, personal references, and endorsements from local volunteer organizations and municipalities.
- **Zero-Cash & Receipt-Only Reimbursement:** Helpers never handle cash upfront and never receive access to bank cards. Purchases are reimbursed directly by the relative upon uploading a verified photo of the store or pharmacy receipt.
- **Real-Time Visit Transparency:** Live order progression (`Accepted` → `In Transit` → `Completed`) with timestamped on-site arrival check-ins and post-visit reviews.
- **Strict Operational Boundaries:** Explicitly scoped to non-medical household support, digital literacy assistance, and companionship—prohibiting financial or legal document handling.
- **Persistent SOS Escalation:** One-tap emergency protocol connecting users with local emergency services, platform safety coordinators, and designated family contacts.

---

## User Workflows

### 1. Remote Relative (Orderer)
- **Request Creation:** Selects assistance category (*Groceries*, *Pharmacy & Errands*, *Tech Support*, *Companionship*), specifies address, preferred time window, and care notes.
- **Helper Selection:** Reviews profiles of verified local helpers (students, certified volunteers, vetted neighbors) with ratings, verification badges, and completed visit history.
- **Live Monitoring & Settlement:** Tracks arrival check-ins in real time, inspects uploaded receipt photos, and confirms P2P reimbursement upon task completion.

### 2. Local Helper (Executor)
- **Task Feed:** Browses open requests nearby with clear task descriptions and distance indicators.
- **Guided Execution:** Updates live visit statuses, logs arrival check-ins, uploads receipt photos with itemized totals, and closes visits cleanly.

---

## Technical Architecture

- **Frontend:** React, TypeScript, Vite, Tailwind CSS with a mobile-first Apple Liquid Glass UI system.
- **Telegram Integration:** Native `@twa-dev/sdk` / Telegram WebApp API integration for seamless viewport expansion, user context extraction (`initDataUnsafe`), and haptic feedback.
- **Backend & Realtime Sync:** Supabase (PostgreSQL, Realtime subscriptions for instant state synchronization between relative and helper clients, and Storage buckets for receipt verification).

---

## Contributors

This project was developed as part of the **kood/Garage48 Empowering Women Ukraine Hackathon 2026**.

- **Oleksii Boiko**
- **Daniil Kalitenko**
- **Daria Panibratova**

---

## License

This project is licensed under the [GNU General Public License v3.0](LICENSE).
