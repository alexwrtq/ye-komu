<div align="center">
  <img src="docs/assets/banner.png" alt="Є кому (Ye Komu) Banner" width="100%" />

  <h1>Є кому (Ye Komu)</h1>
</div>

<p align="right">
  <b>English</b> |
  <a href="README.uk.md">Українська</a>
</p>

<p align="center">
  <a href="https://t.me/yekomu_bot">
    <img src="https://img.shields.io/badge/Telegram_Bot-@yekomu__bot-26A5E4?style=for-the-badge&logo=telegram&logoColor=white" alt="Telegram Bot" />
  </a>
  <a href="https://ye-komu.vercel.app">
    <img src="https://img.shields.io/badge/Live_Demo-ye--komu.vercel.app-0137FC?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
  </a>
</p>

<p align="center">
  <a href="https://core.telegram.org/bots/webapps"><img src="https://img.shields.io/badge/Platform-Telegram%20Mini%20App-26A5E4?style=flat-square&logo=telegram&logoColor=white" alt="Telegram Mini App" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" /></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind%20CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" /></a>
  <a href="https://supabase.com/"><img src="https://img.shields.io/badge/Backend-Supabase%20Realtime-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPLv3-blue.svg?style=flat-square" alt="License: GPL v3" /></a>
</p>

> **Trusted peer-to-peer household assistance platform connecting remote relatives with verified local helpers for elderly care in Ukraine.**

---

## App Preview

<table>
  <tr>
    <td align="center" width="25%">
      <img src="docs/assets/01-onboarding.png" alt="Care Dashboard & Quick Support" width="100%" />
      <br />
      <sub><b>1. Care Dashboard</b><br />One-tap request & 24/7 coordinator</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/assets/02-map-order.png" alt="OpenStreetMap Pin Picker" width="100%" />
      <br />
      <sub><b>2. Smart Pin-Picker</b><br />OpenStreetMap address & entrance details</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/assets/03-verification.png" alt="Diia & BankID KYC" width="100%" />
      <br />
      <sub><b>3. Helper Verification</b><br />Diia.Signature, BankID & live camera</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/assets/04-receipt-sos.png" alt="Live Visit & SOS Escalation" width="100%" />
      <br />
      <sub><b>4. Live Visit & SOS</b><br />Real-time GPS check-in & SOS button</sub>
    </td>
  </tr>
</table>

---

## Overview

Millions of Ukrainian families are separated by distance, leaving elderly parents and relatives living alone while their children reside in other cities or abroad. When a senior needs groceries, pharmacy runs, help with a smartphone, or simple companionship, relatives are forced to rely on unverified local chat groups—creating significant trust and safety risks.

**Є кому** solves this by embedding a structured, transparent care-coordination workflow directly inside **Telegram Mini Apps**, eliminating onboarding friction while enforcing strict safety and financial safeguards.

*Developed for the **kood/Garage48 Empowering Women Ukraine Hackathon** (Zhytomyr, 2026).*

---

## Core Value & Safety Architecture

Trust is the foundational layer of the platform. Every interaction is designed to protect both the elderly recipient and the remote payer:

- **Vetted Helper Network:** Multi-step verification combining government ID checks (**Diia.Signature / BankID NBU**), live-only camera selfies, personal references, and endorsements from local volunteer organizations and municipalities.
- **Zero-Cash & Receipt-Only Reimbursement:** Helpers never handle cash upfront and never receive access to bank cards. Purchases are reimbursed directly by the relative upon uploading a verified photo of the store or pharmacy receipt.
- **Real-Time Visit Transparency:** Live order progression (`Accepted` → `In Transit` → `Completed`) with timestamped on-site arrival check-ins and post-visit reviews.
- **Strict Operational Boundaries:** Explicitly scoped to non-medical household support, digital literacy assistance, and companionship—prohibiting financial or legal document handling.
- **Persistent SOS Escalation:** One-tap emergency protocol connecting users with local emergency services, platform safety coordinators, and designated family contacts.

---

## User Workflows

### 1. Remote Relative (Orderer)
- **Request Creation:** Selects assistance category (*Groceries*, *Pharmacy & Errands*, *Tech Support*, *Companionship*), specifies address via interactive OpenStreetMap pin-picker, preferred time window, and care notes.
- **Helper Selection:** Reviews profiles of verified local helpers (students, certified volunteers, vetted neighbors) with ratings, verification badges, and completed visit history.
- **Live Monitoring & Settlement:** Tracks arrival check-ins in real time, inspects uploaded receipt photos, and confirms P2P reimbursement upon task completion.

### 2. Local Helper (Executor)
- **Task Feed:** Browses open requests nearby with clear task descriptions and distance indicators.
- **Guided Execution:** Updates live visit statuses, logs arrival check-ins, uploads receipt photos with itemized totals, and closes visits cleanly.

---

## Technical Architecture

- **Frontend:** React, TypeScript, Vite, Tailwind CSS with a mobile-first Apple Liquid Glass UI system.
- **Maps & Geocoding:** Leaflet + OpenStreetMap with Photon autocomplete and Nominatim reverse geocoding.
- **Telegram Integration:** Native `@twa-dev/sdk` / Telegram WebApp API integration for seamless viewport expansion, user context extraction (`initDataUnsafe`), and haptic feedback.
- **Backend & Realtime Sync:** Supabase (PostgreSQL, Row Level Security, Realtime subscriptions for instant state synchronization between relative and helper clients, and Storage buckets for receipt verification).

---

## Contributors

This project was developed as part of the **kood/Garage48 Empowering Women Ukraine Hackathon 2026**.

- **Oleksii Boiko**
- **Daniil Kalitenko**
- **Daria Panibratova**

---

## License

This project is licensed under the [GNU General Public License v3.0](LICENSE).
