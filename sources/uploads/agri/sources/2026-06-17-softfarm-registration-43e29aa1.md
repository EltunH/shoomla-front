---
title: "SoftFarm — Registration & login (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-registration]]"
tags: [competitor, reference-app, softfarm, auth, registration, scope]
---

# SoftFarm — Registration & login

> TL;DR: SoftFarm is a **free online** system for **planning, accounting and analysis** of farm business covering **crop husbandry AND cattle breeding (livestock)**. Standard self-service auth: promo site → Login (username/password, remember-me, reset password) / Sign Up (full name, email, phone, captcha) → email confirmation link. Only transcript facts.

> ⚠ Single tutorial video. Don't infer the full model.

## Product positioning (from intro)
- Domain stated: **crop husbandry + cattle breeding (livestock)**. (Broader than agri's current orchard/vineyard focus.)
- Purpose: **planning, accounting, analysis**.
- Pricing: **free**, online/SaaS.
- Public **promo site** (soft.farm) separate from the app: info, cooperation, news, agent/consulting contact.

## Auth flow
- **Login**: username + password; **Remember me** (persistent session); **Reset password** link.
- **Sign Up** (self-service registration): full name, email, phone, **verification code (captcha)** → Sign Up button.
- **Email confirmation link** required to activate the account.

## Relation to agri (comparison, not a decision)
- agri auth = **JWT + bcrypt** ([[decisions/0002-tech-stack]]); SoftFarm shows a conventional self-service signup + email-verify flow.
- ⚠ **Difference**: SoftFarm is **self-service public SaaS** (anyone signs up). agri ~~is currently scoped as **single-organization, single-tenant, real customer**~~ → **LINT 2026-09-24:** multi-tenant məhsul ([[decisions/0008-multi-tenancy-org-scoping]], [[decisions/0012-rls-faz0]]); təşkilatı platforma admini yaradır ([[decisions/0016-platform-admin]]) — **admin-provisioned**, not open signup. Email-verify/reset-password are still relevant patterns; open public signup is **not** an agri requirement (no decision changed).
- **Livestock**: SoftFarm covers cattle breeding; agri scope is crop/orchard-only so far. Noted as a competitor scope difference, not an agri requirement.

## Links
- [[entities/orgs/softfarm]]
- [[decisions/0002-tech-stack]]
- [[decisions/0006-multi-farm-single-tenant]]
