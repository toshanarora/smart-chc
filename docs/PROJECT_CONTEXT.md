# Smart CHC — Project Context

**Project:** Smart Custom Hiring Centers (Smart CHC)  
**Project Type:** EPICS  
**Institution:** VIT Bhopal  
**Current Stage:** Phase 1 — Development  
**Deadline:** Phase 1 progress/report deadline: 28 November 2026

---

## 1. Project Vision

Smart CHC is a digital agricultural machinery-sharing and rental marketplace designed to connect farmers who own agricultural equipment with farmers who need equipment but cannot afford to purchase it.

The platform allows equipment owners to list machinery that is underutilized, while other farmers can discover, request, and rent it for specified periods.

The goal is to improve machinery accessibility, affordability, equipment utilization, and income opportunities for farmers.

### Example

A farmer owns two tractors but regularly uses only one. Another farmer needs a tractor for a month but cannot afford to buy one. Smart CHC enables the second farmer to rent the unused tractor from the first farmer.

---

## 2. Core Users

### Farmer
A single account can act as both a renter and an equipment owner.

Farmers can:
- Register and manage their profile.
- Browse agricultural machinery.
- Search and filter equipment.
- Check equipment availability.
- Request rentals.
- Track rentals.
- Request rental extensions.
- View rental history.
- Submit reviews after completed rentals.

### Equipment Owner
An equipment owner can:
- List agricultural equipment.
- Manage listings and rental rates.
- Set availability.
- Receive rental requests.
- Accept or reject requests.
- Manage ongoing rentals.
- Respond to extension requests.
- Track rented and available equipment.
- View rental history.
- Review renters after completed rentals.

### Administrator
Administrators govern and monitor the platform.

They can:
- Manage users.
- Review equipment listings.
- Approve or reject listings.
- Monitor rentals.
- Handle reports and complaints.
- Suspend accounts when justified.
- Monitor platform activity.
- View analytics.
- Review suspicious behavioral patterns.
- Maintain platform accountability and audit records.

---

## 3. Core Features

### User Management
- Registration and login.
- User profiles.
- Authentication and authorization.
- Secure access control.
- Farmer accounts capable of renting and lending.

### Equipment Marketplace
- Equipment listings with photos.
- Equipment category, name, brand and model.
- Specifications and condition.
- Rental price and rental unit.
- Owner information.
- Location.
- Operator availability.
- Fuel responsibility.
- Delivery and transportation information.
- Equipment detail page.

### Search and Discovery
Search and filter equipment using:
- Equipment category.
- Location.
- Rental price.
- Availability dates.
- Equipment condition.
- Operator availability.

Search results must respect requested dates and equipment availability.

### Equipment Management
Owners can:
- Create and edit equipment listings.
- Manage photos and details.
- Set rental prices.
- Manage availability.
- Mark equipment unavailable.
- Schedule maintenance/unavailability.
- View booking and rental activity.

### Rental Management
The platform supports the rental lifecycle:

1. Renter selects equipment.
2. Renter selects the desired rental period.
3. System checks availability.
4. Rental request is submitted.
5. Owner accepts or rejects the request.
6. Approved rental is scheduled.
7. Rental becomes active.
8. Equipment is returned.
9. Rental is completed.
10. Eligible users can submit reviews.

The system must prevent overlapping confirmed rentals.

### Rental Extensions
1. Renter requests an extension by selecting a new return date.
2. System checks equipment availability and booking conflicts.
3. Owner receives the extension request.
4. Owner approves or rejects it.
5. If approved, rental dates are updated.
6. Both parties are notified.

### Rental History
Renters and equipment owners should have access to their relevant rental history.

Important rental records should not be casually deleted or silently altered by administrators.

### Reviews and Ratings
Reviews should be tied to actual completed rentals.

Renters may review owners/equipment.

Owners may review renters.

Review data will later support the AI-assisted trust and risk analysis system.

### Notifications
The system should provide notifications for events such as:
- Rental request received.
- Request accepted or rejected.
- Rental approaching.
- Rental started.
- Return approaching.
- Extension requested.
- Extension approved or rejected.
- Rental overdue.
- Rental completed.
- Listing approved or rejected.

Initial implementation may use an in-app notification system.

---

## 4. Admin Dashboard

The administrator dashboard is a functional governance and monitoring system.

### User Management
- User search.
- Account status.
- User activity.
- Rental history.
- Listing history.
- Reports and complaints.
- Account suspension and reactivation.

### Equipment Verification
- Pending listings.
- Listing inspection.
- Approval and rejection.
- Rejection reasons.
- Requests for corrections.
- Listing suspension.

### Rental Monitoring
- Requested rentals.
- Approved/upcoming rentals.
- Active rentals.
- Overdue rentals.
- Extension requests.
- Completed rentals.
- Cancelled rentals.
- Disputes and reported incidents.

### Analytics
Potential metrics:
- Registered farmers.
- Active users.
- Equipment inventory.
- Equipment categories.
- Rental demand.
- Rental activity.
- Completed and cancelled rentals.
- Equipment utilization.
- Geographical distribution.
- Popular equipment.
- Rental pricing patterns.

### Audit Logs
Important administrative actions should be recorded.

An audit entry should ideally contain:
- Administrator.
- Action.
- Timestamp.
- Affected record.
- Reason.
- Relevant previous and updated values.

---

## 5. Future AI Integration

AI is planned for later phases and is not a requirement for the initial implementation.

The long-term objective is to use rental history, ratings, reviews, complaints, and behavioral patterns to help administrators identify potentially problematic rental behavior.

### Potential renter signals
- Repeated late returns.
- Frequent cancellations.
- Rental disputes.
- Equipment damage reports.
- Consistent negative rental feedback.

### Potential equipment-owner signals
- Frequent cancellations after approval.
- Misrepresented equipment.
- Repeated availability conflicts.
- Equipment condition complaints.
- Delivery or fulfillment issues.

AI should generate explainable risk indicators and evidence summaries for administrators.

It should not automatically blacklist or permanently label users.

Admin review, evidence, fairness, privacy, and the ability to challenge inaccurate information are important.

Phase 1 should therefore establish structured and reliable rental records that could support future AI analysis.

---

## 6. Future Scope

Features that are planned for future phases rather than being priorities for the initial prototype:

- Native Android/iOS application.
- AI-assisted trust and risk analysis.
- Online payment gateway.
- Commissions and settlements.
- Refunds and deposits.
- Advanced analytics.
- Equipment recommendations.
- GPS or IoT tracking.
- Advanced delivery/logistics support.
- Additional regional languages.

---

## 7. Technology Stack

### Frontend — Current Development
- React.
- Vite.
- JavaScript.
- Tailwind CSS v4.
- React Router.
- Lucide React.

### Backend — Planned
- Java.
- Spring Boot.
- REST API architecture.

### Database — Planned
- PostgreSQL.

### Development Tools
- VS Code.
- Git.
- GitHub.
- Maven.
- Node.js/npm.

The architecture should be web-first and API-oriented, allowing a future mobile application to reuse backend functionality.

---

## 8. Current Development Environment

Development machine environment verified:

- Git: 2.54.0
- Node.js: 24.12.0
- npm: 11.6.2
- Java: 25.0.1
- Maven: 3.9.16

PowerShell blocks the standard `npm` script in the current configuration. Use:

`npm.cmd`

For example:

`npm.cmd install`

`npm.cmd run dev`

`npm.cmd run build`

---

## 9. Repository Structure

Current repository:

Smart CHC/
├── docs/
│   └── PROJECT_CONTEXT.md
└── frontend/
    ├── node_modules/
    ├── public/
    ├── src/
    ├── package.json
    ├── package-lock.json
    └── vite.config.js

Planned repository expansion:

Smart CHC/
├── docs/
├── frontend/
└── backend/

The backend folder will be added when backend initialization begins.

---

## 10. Frontend Structure

Current `frontend/src` structure:

src/
├── assets/
├── components/
│   ├── common/
│   ├── equipment/
│   └── layout/
├── hooks/
├── pages/
│   ├── Admin/
│   ├── Auth/
│   ├── Dashboard/
│   ├── Home/
│   └── Marketplace/
├── routes/
├── services/
├── styles/
├── utils/
├── App.css
├── App.jsx
├── index.css
└── main.jsx

Folders are created, but the actual application components and pages are still to be implemented.

---

## 11. Current Progress

### Completed
- GitHub repository created.
- Repository cloned locally.
- Local repository connected to GitHub.
- React/Vite frontend created.
- Development server successfully tested.
- Tailwind CSS configured and tested.
- React Router installed.
- Lucide React installed.
- Frontend directory architecture created.
- Root directory cleaned of accidental npm installation.
- `docs` directory created.

### Not yet completed
- Project context documentation committed.
- Frontend starter code cleanup.
- Smart CHC homepage.
- Marketplace UI.
- Equipment listing/detail pages.
- Authentication UI.
- Farmer dashboard.
- Admin dashboard.
- Backend.
- Database.
- API integration.
- Rental lifecycle implementation.

---

## 12. Team Workflow

The project has four student team members.

Work should be divided into independent modules with clear ownership.

Before assigning work:
- Establish the shared architecture.
- Define folder ownership.
- Define interfaces between modules.
- Use Git branches.
- Avoid multiple team members editing the same files.
- Integrate and test modules before merging.

AI assistance:
- ChatGPT acts as the primary technical guide, architecture collaborator, debugging partner, and integration assistant.
- Claude may be used as an additional coding/review assistant for isolated tasks.

AI-generated code must be reviewed, understood, and tested before integration.

---

## 13. Development Principles

1. Build a working product rather than a collection of mock screens.
2. Prioritize deadline requirements and a functional prototype.
3. Avoid unnecessary complexity.
4. Keep frontend, backend, and business logic organized.
5. Never expose credentials or API keys in GitHub.
6. Use secure authentication and authorization.
7. Prevent equipment booking conflicts.
8. Maintain reliable rental records.
9. Record important administrative actions.
10. Build with future mobile and AI expansion in mind, without overengineering Phase 1.
11. Test features before declaring them complete.
12. Maintain this document as the project evolves.

---

## 14. Immediate Next Tasks

1. Finalize and commit this context document.
2. Clean the default Vite starter files.
3. Establish frontend design conventions.
4. Build Smart CHC homepage.
5. Create reusable UI components.
6. Implement marketplace UI.
7. Establish backend architecture.
8. Define database entities and relationships.
9. Integrate frontend and backend incrementally.
10. Divide work among the four team members based on stable modules.

---

**This document is the shared project reference. Update it whenever important architecture, scope, technology, or workflow decisions change.**

## Backend Architecture Update (28 November 2026)

The backend has started as a feature-organized Spring Boot modular monolith in `smart-chc-backend/`. It targets Java 21, PostgreSQL 17, and REST DTOs for the React and future mobile clients. JDBC handles persistence and Flyway migrations are the schema source of truth. Database URL, user, password, JWT signing key, and frontend origin are environment-configured.

### Initial schema

The initial migration creates **17 tables**: `users`, `roles`, `user_roles`, `farmer_profiles`, `farmer_addresses`, `equipment_categories`, `equipment_listings`, `equipment_images`, `equipment_blocked_periods`, `rental_requests`, `rentals`, `rental_extensions`, `rental_condition_records`, `reviews`, `complaints`, `notifications`, and `admin_audit_logs`. Payment tables are intentionally out of Phase 1. A farmer can both list and rent equipment; FARMER and ADMIN are the initial platform roles.

Rental periods count both the start and end date. Pending requests do not hold equipment. Approval and extension approval lock the equipment listing and recheck availability within a transaction. A PostgreSQL exclusion constraint independently prevents overlapping scheduled/active rentals. Maintenance/owner blocks are checked too. The physical rental lifecycle is SCHEDULED, ACTIVE, COMPLETED, CANCELLED; overdue is derived, while complaints have their own workflow. Agreed rates/totals and extension decisions are retained as history.

### API and security

The backend README lists API routes, request setup, environment variables, and current behavior. Authentication uses BCrypt passwords and stateless JWT bearer tokens. Public routes are limited to health, authentication, and marketplace reads; write operations require authentication and admin operations require ADMIN. CORS is restricted to the configured frontend origin. The initial API covers account registration/login, profiles, catalog, addresses, availability, requests, rentals/extensions, reviews, complaints, notifications, moderation, and admin audit records.

### Implementation caveats

Equipment photos currently store references only; binary upload hosting is not implemented. Admin provisioning is an operator action for the prototype. Review/read visibility and complaint target rules should be reviewed before deployment. Payment processing, identity-document verification, automated AI risk decisions, and push/email delivery are not included.
