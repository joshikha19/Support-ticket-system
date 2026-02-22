# Support Ticket System

A production-quality support ticket management system with AI-powered classification, built with Django REST Framework, React, PostgreSQL, and Docker.

![Python](https://img.shields.io/badge/Python-3.11-blue)
![Django](https://img.shields.io/badge/Django-4.2-green)
![React](https://img.shields.io/badge/React-19-61dafb)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED)

---

## Architecture Overview

```
┌──────────────────────────────────────────────────┐
│                   Frontend                        │
│              React + Vite (Nginx)                 │
│  LoginPage │ TicketForm │ TicketList │ Dashboard   │
└───────────┬──────────────────────────────────────┘
            │  HTTP /api/*
┌───────────▼──────────────────────────────────────┐
│                   Backend                         │
│           Django REST Framework + Gunicorn         │
│   ┌──────────┐  ┌────────────┐  ┌───────────┐    │
│   │ Auth API │  │ Tickets API│  │LLM Classify│   │
│   │  (JWT)   │  │Stats (ORM) │  │ (OpenAI)   │   │
│   └────┬─────┘  └─────┬──────┘  └─────┬──────┘   │
└────────┼──────────────┼───────────────┼──────────┘
         │              │               │
┌────────▼──────────────▼──────┐  ┌─────▼──────┐
│        PostgreSQL 15         │  │ OpenAI API │
│  (CheckConstraints enforced) │  │ (optional) │
└──────────────────────────────┘  └────────────┘
```

## Tech Stack & Justifications

### PostgreSQL (not SQLite)
- **Production-grade**: Supports concurrent connections, ACID compliance, and data integrity
- **CheckConstraints**: DB-level enforcement of valid `category`, `priority`, and `status` values
- **Advanced aggregation**: `TruncDate`, `Count`, `Avg` run natively at DB level
- **Docker-ready**: Official `postgres:15-alpine` image with health checks

### LLM Integration (OpenAI)
- Reads `OPENAI_API_KEY` from environment — **never hardcoded**
- Structured prompt restricts output to valid categories and priorities
- Response validation ensures only valid values are accepted
- **Graceful degradation**: if API key missing or call fails, returns `null` — ticket submission never breaks

### Aggregation Strategy (`/api/tickets/stats/`)
- Uses Django ORM `Count`, `Avg`, and `TruncDate` exclusively
- **Zero Python loops** — all computation at database level
- Safely handles empty databases (returns `0` / empty objects)

### Docker Architecture
- **3-service compose**: `db` (PostgreSQL) → `backend` (Django/Gunicorn) → `frontend` (Nginx)
- Backend waits for DB health check before starting
- Migrations run automatically on container startup
- Frontend Nginx proxies `/api/*` to backend service

---

## Quick Start

### Prerequisites
- Docker & Docker Compose installed

### Run with Docker (Recommended)

```bash
# 1. Clone the repository
git clone <repo-url> && cd ticket-system

# 2. (Optional) Set your OpenAI API key in .env
#    The system works without it — classification returns null suggestions

# 3. Build and start all services
docker-compose up --build

# 4. Open in browser
#    Frontend: http://localhost
#    Backend API: http://localhost:8000/api/tickets/
#    Admin: http://localhost:8000/admin/
```

### Environment Variables

| Variable | Default | Description |
|---|---|---|
| `DATABASE_NAME` | `ticket_system` | PostgreSQL database name |
| `DATABASE_USER` | `postgres` | PostgreSQL user |
| `DATABASE_PASSWORD` | `postgres` | PostgreSQL password |
| `DATABASE_HOST` | `db` | Database host (Docker service name) |
| `DATABASE_PORT` | `5432` | Database port |
| `SECRET_KEY` | (insecure default) | Django secret key |
| `OPENAI_API_KEY` | _(empty)_ | OpenAI API key (optional) |
| `DEBUG` | `False` | Django debug mode |

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register/` | Register new user (returns JWT) |
| `POST` | `/api/auth/login/` | Login (returns access + refresh tokens) |
| `POST` | `/api/auth/refresh/` | Refresh expired access token |
| `GET` | `/api/auth/me/` | Get current user profile |
| `POST` | `/api/tickets/` | Create a new ticket |
| `GET` | `/api/tickets/` | List tickets (newest first) |
| `PATCH` | `/api/tickets/<id>/` | Update ticket fields |
| `GET` | `/api/tickets/stats/` | Aggregated statistics |
| `POST` | `/api/tickets/classify/` | LLM classification |

> All ticket endpoints require JWT authentication (`Authorization: Bearer <token>`).

### Filtering & Search
```
GET /api/tickets/?category=billing&priority=high&status=open
GET /api/tickets/?search=payment+issue
```
All filters are combinable.

### Stats Response
```json
{
  "total_tickets": 42,
  "open_tickets": 15,
  "avg_tickets_per_day": 3.5,
  "priority_breakdown": { "low": 10, "medium": 18, "high": 9, "critical": 5 },
  "category_breakdown": { "billing": 12, "technical": 20, "account": 5, "general": 5 }
}
```

---

## Frontend Features

- **Login / Register**: Two-panel auth page with JWT-based authentication, auto-login after registration, session persistence via localStorage
- **TicketForm**: Auto-classifies description via LLM with loading spinner, AI suggestion badges, user override
- **TicketList**: Filters by category/priority/status, search bar, inline status updates via PATCH, skeleton loaders
- **StatsDashboard**: Real-time totals, open rate, priority & category breakdowns, auto-refresh on ticket creation

---

## Known Limitations & Future Improvements

- **Pagination UI**: Backend supports pagination; frontend doesn't yet show pages.
- **Real-time**: Uses polling (refresh key). Could upgrade to WebSockets.
- **LLM cost**: Every description change triggers a classify call (debounced). Could add explicit "Classify" button.
- **Testing**: Unit tests included but integration/E2E tests could be expanded.

---

## Commit Strategy

1. Backend setup (Django + PostgreSQL config)
2. Ticket model with DB constraints
3. API endpoints + filtering
4. Stats endpoint (ORM aggregation)
5. LLM classification endpoint
6. React frontend (form + list + dashboard)
7. JWT Authentication (register, login, protected routes)
8. Docker containerization
9. README documentation
