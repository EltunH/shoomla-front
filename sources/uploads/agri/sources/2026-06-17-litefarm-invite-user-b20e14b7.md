---
title: "LiteFarm — Inviting a user"
type: source
product: LiteFarm
source_kind: video transcript (clean)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-invite-user]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, users, roles, invite, hr, auth, rbac, reference]
quality: clean
---

# LiteFarm — Inviting a user

> **LiteFarm** (≠ SoftFarm). Raw: [[raw/transcripts/2026-06-17-litefarm-invite-user]] · Entity: [[entities/orgs/litefarm]]

## Summary

Invite people to a farm. Each person has a **role** and a profile; invites are email-based.

## Roles

- **Farm owner**, **Farm manager**, **Farm worker**, **Extension officer**.
- (Owner can be invited too if the LiteFarm farm was created by someone else.)
- **Extension officer** = external advisor with multi-farm access (cf. [[sources/2026-06-17-litefarm-openteam-presentation-2021]]).
- ⚠ **Permissions are the SAME** for extension officer and farm manager; the distinguishing concern is **data ownership**, which always belongs to the **farm owner** (per "Reviewing the people page" tutorial, 2026-06-17).

## People page — user states & management ("Reviewing the people page" tutorial)

- The People page lists users by state: **active** (has access), **Invited** (not yet accepted), **Inactive** (disinvited/revoked).
- Click a user → review/edit **first name, last name, email, role, hourly wage** → **Save**.
- **Revoke user access** → user becomes **Inactive**, loses data access, but **their info remains in the system for recordkeeping** (soft-delete, not hard delete).

## Invite flow

1. Home → **sprout icon** → **People** → scroll down → **Invite user**.
2. Fields: **name, role, email, gender, birth year, hourly wage, phone number**.
3. **Email rules**:
   - Only **farm worker** does **not** require an email.
   - No email → that user **cannot sign in** (email can be added later).
   - For email-required roles (manager, owner, extension officer), **all inputs except email** can be changed later.
4. Click **Invite** → if email included, invitee gets an email invite to log in.
5. **Status = "Invited"** → changes once a **new user** finishes account setup, or an **existing user** accesses via the email invite.

## agri takeaways

- **Role set** (owner / manager / worker / extension officer) is a concrete **RBAC** reference for agri's **HR + Auth** ([[syntheses/project-overview]], [[decisions/0002-tech-stack]] JWT). Note the **extension officer** = external multi-farm advisor role — relevant to agri's multi-farm model ([[decisions/0006-multi-farm-single-tenant]]).
- **Worker-without-email** pattern: workers can exist as records without login (no email) and be upgraded to a login later — useful for agri where field workers may be tracked for wages/tasks without app accounts. Email = the sign-in identity.
- **User profile fields**: name, gender, birth year, **hourly wage**, phone — hourly wage on the user record ties labor cost to tasks (cf. LiteFarm finance: cost per task/person, [[sources/2026-06-17-litefarm-openteam-presentation-2021]]).
- **Invited → active → inactive lifecycle** for memberships: invited (pending) → active (accepted) → inactive (revoked). **Revoke = soft-delete** (membership retained for recordkeeping) — matches agri's no-delete/audit stance ([[concepts/financial-record-model]]).
- **Permission equivalence** (manager ≡ extension officer; owner holds data ownership) — simplifies agri RBAC: few permission tiers + a distinct owner/data-ownership concept rather than many roles.
