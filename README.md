# 🎉 EventHive API

A backend REST API for an **event and ticket booking platform**. Organizers create and manage community events. Attendees browse events, book tickets with live seat availability and automatic price calculation, and manage their own bookings.

|                     |                                                                                     |
| :------------------ | :---------------------------------------------------------------------------------- |
| **Live API**        | https://event-hive-api-dxw9.onrender.com                                            |
| **Interview Video** | https://youtu.be/WLNwLwjj8Zo
| **GitHub Repo**     | https://github.com/saiffardin/event-hive-api                                        |
| **Base path**       | `/api/v1`                                                                           |

---

## 📑 Table of Contents

- [Tech Stack](#-tech-stack)
- [Features](#-features)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Project Structure](#-project-structure)
- [Database Schema](#-database-schema)
- [Authentication](#-authentication)
- [Response Format](#-response-format)
- [API Endpoints](#-api-endpoints)
  - [Auth](#auth)
  - [Events](#events)
  - [Bookings](#bookings)
- [HTTP Status Codes](#-http-status-codes)

---

## 🛠️ Tech Stack

| Technology                | Usage                                                                    |
| :------------------------ | :----------------------------------------------------------------------- |
| **Node.js 22 (LTS)**      | Runtime                                                                  |
| **TypeScript**            | Strict mode (`strict: true`)                                             |
| **Express 5**             | HTTP server, modular layered architecture (route → controller → service) |
| **PostgreSQL** + **`pg`** | Database via native `Pool`. Raw, parameterized SQL only, with no ORM     |
| **bcrypt**                | Password hashing (10 salt rounds)                                        |
| **jsonwebtoken**          | JWT authentication                                                       |
| **Zod**                   | Request body validation through a custom middleware                      |
| **tsup**                  | Production build (bundles to `dist/server.js`)                           |

---

## ✨ Features

- **Role-based access**: two roles, `attendee` and `organizer`, enforced by JWT middleware.
- **Event management**: organizers create, update and delete their own events.
- **Search**: case-insensitive partial search on event title and description.
- **Seat inventory**: booking decrements `available_seats`, and cancelling returns the seats. Changing `total_seats` recalculates availability from the tickets already sold.
- **Safe concurrency**: bookings, cancellations, updates and deletes run in database transactions with row locks (`SELECT ... FOR UPDATE`), so seats can never be oversold.
- **Exact pricing**: `total_price = tickets_booked × price` is calculated with PostgreSQL `NUMERIC`, so there are no floating-point rounding errors.
- **Database-level integrity**: `CHECK`, `UNIQUE`, `NOT NULL` and foreign key constraints back up the application checks.
- **Centralized error handling**: a custom `AppError` class and a single error middleware. Stack traces and raw SQL errors are never exposed.

---

## 🚀 Getting Started

### Prerequisites

- Node.js 22.x
- A PostgreSQL database (local, or hosted on NeonDB / Supabase / Aiven)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/saiffardin/event-hive-api.git
cd event-hive-api

# 2. Install dependencies
npm install

# 3. Create your environment file and fill in the values
cp .env.example .env

# 4. Start the development server (auto-reloads on change)
npm run dev
```

The tables (`users`, `events`, `bookings`) are **created automatically** on startup if they don't exist. If the database can't be reached, the server exits with an error instead of starting.

### Scripts

| Command             | Description                                             |
| :------------------ | :------------------------------------------------------ |
| `npm run dev`       | Start in development mode with hot reload (`tsx watch`) |
| `npm run typecheck` | Type-check the project without emitting files           |
| `npm run build`     | Type-check, then bundle for production into `dist/`     |
| `npm start`         | Run the production build (`node dist/server.js`)        |
| `npm run format`    | Format the code with Prettier                           |

### Deployment (Render)

- **Build command:** `npm install && npm run build`
- **Start command:** `npm start`
- Set every variable from [Environment Variables](#-environment-variables) in the Render dashboard, plus `NODE_ENV=production`.

---

## 🔐 Environment Variables

Create a `.env` file in the project root (see `.env.example`):

```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://<user>:<password>@<host>:5432/<database>?sslmode=require
JWT_SECRET=<a-long-random-secret>
JWT_EXPIRES_IN=7d
```

| Variable         | Required | Description                                                                       |
| :--------------- | :------: | :-------------------------------------------------------------------------------- |
| `PORT`           |    No    | Port the server listens on (default `5000`)                                       |
| `NODE_ENV`       |    No    | `development` or `production`. In production, request logs go to the console only |
| `DATABASE_URL`   | **Yes**  | PostgreSQL connection string                                                      |
| `JWT_SECRET`     | **Yes**  | Secret used to sign and verify tokens. Use a long random string                   |
| `JWT_EXPIRES_IN` | **Yes**  | Token lifetime, e.g. `7d`, `12h`, `30m`. Always include a unit                    |

The server refuses to start if a required variable is missing.

> 💡 Generate a strong secret with:
> `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`

---

## 📂 Project Structure

```text
src/
├── app.ts                      # Express app: middlewares, routes, 404 and error handler
├── server.ts                   # Entry point: initializes the DB, then starts listening
├── config/
│   ├── db.ts                   # pg Pool + table creation (initDB)
│   └── env.ts                  # Loads and validates environment variables
├── constants/
│   └── enums.ts                # UserRole, BookingStatus
├── middlewares/
│   ├── checkAuth.ts            # JWT verification + role check, sets req.user
│   ├── validateZodRequest.ts   # Validates req.body against a Zod schema
│   ├── globalErrorHandler.ts   # Centralized error responses
│   └── logger.ts               # Request logger (method, URL, status, duration)
├── routes/
│   └── index.ts                # Mounts module routers under /api/v1
├── types/
│   └── express.d.ts            # Adds `user` to Express's Request type
├── utils/
│   ├── AppError.ts             # Custom error class (statusCode + field errors)
│   ├── jwtHelpers.ts           # generateToken / verifyToken
│   ├── parseId.ts              # Validates :id path params
│   └── withTransaction.ts      # BEGIN / COMMIT / ROLLBACK helper
└── modules/
    ├── auth/                   # signup, login
    ├── event/                  # event CRUD + search
    └── booking/                # book, list my bookings, cancel
```

Each module follows the same layered pattern:

```text
<module>.route.ts       → URL + middlewares (auth, validation)
<module>.controller.ts  → reads the request, sends the response
<module>.service.ts     → business rules + SQL
<module>.validation.ts  → Zod schemas and inferred types
<module>.interface.ts   → TypeScript interfaces
```

---

## 🗄️ Database Schema

### `users`

| Column                      | Type           | Constraints                                                          |
| :-------------------------- | :------------- | :------------------------------------------------------------------- |
| `id`                        | `SERIAL`       | Primary key                                                          |
| `name`                      | `VARCHAR(255)` | `NOT NULL`                                                           |
| `email`                     | `VARCHAR(255)` | `NOT NULL`, `UNIQUE`                                                 |
| `password`                  | `VARCHAR(255)` | `NOT NULL`. bcrypt hash, **never returned**                          |
| `role`                      | `VARCHAR(20)`  | `NOT NULL`, default `attendee`, `CHECK` in (`attendee`, `organizer`) |
| `created_at` / `updated_at` | `TIMESTAMPTZ`  | `NOT NULL`, default `NOW()`                                          |

### `events`

| Column                      | Type             | Constraints                                                                   |
| :-------------------------- | :--------------- | :---------------------------------------------------------------------------- |
| `id`                        | `SERIAL`         | Primary key                                                                   |
| `title`                     | `VARCHAR(255)`   | `NOT NULL`                                                                    |
| `description`               | `TEXT`           | `NOT NULL`                                                                    |
| `category`                  | `VARCHAR(100)`   | `NOT NULL`                                                                    |
| `date`                      | `TIMESTAMPTZ`    | `NOT NULL`                                                                    |
| `location`                  | `VARCHAR(255)`   | `NOT NULL`                                                                    |
| `total_seats`               | `INT`            | `NOT NULL`, `CHECK (total_seats > 0)`                                         |
| `available_seats`           | `INT`            | `NOT NULL`, `CHECK (available_seats >= 0 AND available_seats <= total_seats)` |
| `price`                     | `NUMERIC(10, 2)` | `NOT NULL`, `CHECK (price >= 0)`                                              |
| `organizer_id`              | `INT`            | `NOT NULL`, FK → `users(id)`                                                  |
| `created_at` / `updated_at` | `TIMESTAMPTZ`    | `NOT NULL`, default `NOW()`                                                   |

### `bookings`

| Column                      | Type             | Constraints                                                            |
| :-------------------------- | :--------------- | :--------------------------------------------------------------------- |
| `id`                        | `SERIAL`         | Primary key                                                            |
| `event_id`                  | `INT`            | `NOT NULL`, FK → `events(id)` **`ON DELETE CASCADE`**                  |
| `attendee_id`               | `INT`            | `NOT NULL`, FK → `users(id)`                                           |
| `tickets_booked`            | `INT`            | `NOT NULL`, `CHECK (tickets_booked > 0)`                               |
| `total_price`               | `NUMERIC(10, 2)` | `NOT NULL`, `CHECK (total_price >= 0)`                                 |
| `status`                    | `VARCHAR(20)`    | `NOT NULL`, default `confirmed`, `CHECK` in (`confirmed`, `cancelled`) |
| `created_at` / `updated_at` | `TIMESTAMPTZ`    | `NOT NULL`, default `NOW()`                                            |

`updated_at` is refreshed on every update: event updates, booking cancellations and seat changes.

---

## 🔑 Authentication

1. Get a token from [`POST /api/v1/auth/login`](#2-login).
2. Send it in the `Authorization` header of protected requests. Both formats are accepted:

   ```http
   Authorization: Bearer <JWT_TOKEN>
   Authorization: <JWT_TOKEN>
   ```

- **JWT payload:** `{ "id": <user id>, "role": "<role>" }`, signed with HS256.
- A missing, malformed, expired or invalid token returns **`401`**.
- A valid token with the wrong role returns **`403`**.
- For endpoints with an `:id`, the checks run in this order: invalid id gives **`400`**, then not found gives **`404`**, then not the owner gives **`403`**.

| Role        | Permissions                                                                                                                        |
| :---------- | :--------------------------------------------------------------------------------------------------------------------------------- |
| `attendee`  | Browse and search events, book tickets, view and cancel **own** bookings                                                           |
| `organizer` | Everything an attendee can do, **plus** create, update and delete **own** events. Cannot book tickets for their own events (`403`) |

---

## 📦 Response Format

**Success:**

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Validation error (`400`):**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

**Business rule or auth error:**

```json
{
  "success": false,
  "message": "Insufficient available seats for this event"
}
```

> **Notes on values:**
>
> - `price` and `total_price` are returned as **strings** with 2 decimals (e.g. `"1500.00"`), preserving exact `NUMERIC` precision.
> - All dates are ISO 8601 strings in UTC (e.g. `"2026-12-10T10:00:00.000Z"`).

---

## 🌐 API Endpoints

|  #  | Method   | Endpoint                      | Access                 |
| :-: | :------- | :---------------------------- | :--------------------- |
|  1  | `POST`   | `/api/v1/auth/signup`         | Public                 |
|  2  | `POST`   | `/api/v1/auth/login`          | Public                 |
|  3  | `POST`   | `/api/v1/events`              | Organizer              |
|  4  | `GET`    | `/api/v1/events?search=`      | Public                 |
|  5  | `GET`    | `/api/v1/events/:id`          | Public                 |
|  6  | `PATCH`  | `/api/v1/events/:id`          | Organizer (owner)      |
|  7  | `DELETE` | `/api/v1/events/:id`          | Organizer (owner)      |
|  8  | `POST`   | `/api/v1/bookings`            | Attendee or organizer  |
|  9  | `GET`    | `/api/v1/bookings`            | Any authenticated user |
| 10  | `PATCH`  | `/api/v1/bookings/:id/cancel` | Booking owner          |

---

### Auth

#### 1. Signup

`POST /api/v1/auth/signup` · **Public**

Registers a new user. `role` is optional and defaults to `attendee`.

**Request body**

| Field      | Type   | Rules                                         |
| :--------- | :----- | :-------------------------------------------- |
| `name`     | string | Required, not blank                           |
| `email`    | string | Required, valid email, must be unique         |
| `password` | string | Required, not empty                           |
| `role`     | string | Optional: `attendee` (default) or `organizer` |

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**Success: `201 Created`**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Errors**

| Status | When                                                                        |
| :----- | :-------------------------------------------------------------------------- |
| `400`  | Validation failure (missing or invalid field, invalid role, malformed JSON) |
| `409`  | Email is already registered                                                 |

---

#### 2. Login

`POST /api/v1/auth/login` · **Public**

**Request body**

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**Success: `200 OK`**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Errors**

| Status | When                                                                                                                    |
| :----- | :---------------------------------------------------------------------------------------------------------------------- |
| `400`  | Validation failure                                                                                                      |
| `401`  | Invalid email or password. The same message is used for both, so the response never reveals which emails are registered |

---

### Events

#### 3. Create Event

`POST /api/v1/events` · **Organizer only**

```http
Authorization: Bearer <JWT_TOKEN>
```

`organizer_id` is taken from the token, never from the body. `available_seats` starts equal to `total_seats`.

**Request body**

| Field         | Type    | Rules                                                                            |
| :------------ | :------ | :------------------------------------------------------------------------------- |
| `title`       | string  | Required, not blank                                                              |
| `description` | string  | Required, not blank                                                              |
| `category`    | string  | Required, not blank (e.g. `tech`, `music`, `workshop`)                           |
| `date`        | string  | Required, ISO 8601 date-time **with timezone** (e.g. `2026-12-10T10:00:00.000Z`) |
| `location`    | string  | Required, not blank                                                              |
| `total_seats` | integer | Required, greater than `0`                                                       |
| `price`       | number  | Required, `0` or greater, at most 2 decimal places                               |

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.0
}
```

**Success: `201 Created`**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors**

| Status | When                       |
| :----- | :------------------------- |
| `400`  | Validation failure         |
| `401`  | Missing or invalid token   |
| `403`  | Caller is not an organizer |

---

#### 4. Get All Events

`GET /api/v1/events` · **Public**

| Query param | Description                                                                        |
| :---------- | :--------------------------------------------------------------------------------- |
| `search`    | Optional. Case-insensitive partial match (`ILIKE`) on `title` **or** `description` |

Results are ordered by `created_at`, newest first. A search with no matches returns `200` with `"data": []`.

```http
GET /api/v1/events
GET /api/v1/events?search=TypeScript
```

**Success: `200 OK`**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

---

#### 5. Get Single Event

`GET /api/v1/events/:id` · **Public**

Returns the event together with its organizer's public details.

**Success: `200 OK`**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors**

| Status | When                                |
| :----- | :---------------------------------- |
| `400`  | Invalid id (not a positive integer) |
| `404`  | Event not found                     |

---

#### 6. Update Event

`PATCH /api/v1/events/:id` · **Organizer who created the event**

```http
Authorization: Bearer <JWT_TOKEN>
```

Only the fields sent are changed. At least one is required.

**Updatable fields:** `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. They use the same rules as [Create Event](#3-create-event). Any other field is ignored.

**Seat adjustment rule**

- When `total_seats` is sent: `available_seats = new total_seats − tickets sold`, where tickets sold is the sum of `tickets_booked` over the event's **confirmed** bookings.
- If the new total is lower than the tickets sold, the request is rejected with `400`.
- If `total_seats` isn't sent, `available_seats` doesn't change.
- Changing `price` only affects future bookings. Existing bookings keep their `total_price`.

_Example:_ an event has 50 seats and 10 are sold. Updating `total_seats` to `60` gives `available_seats = 50`.

**Request body**

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Success: `200 OK`** (assuming no tickets sold yet)

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Errors**

| Status | When                                                                                    |
| :----- | :-------------------------------------------------------------------------------------- |
| `400`  | Validation failure, empty body, invalid id, or `total_seats` below tickets already sold |
| `401`  | Missing or invalid token                                                                |
| `403`  | Caller is not an organizer, or not the event's owner                                    |
| `404`  | Event not found                                                                         |

---

#### 7. Delete Event

`DELETE /api/v1/events/:id` · **Organizer who created the event**

```http
Authorization: Bearer <JWT_TOKEN>
```

An event with any **confirmed** booking can't be deleted, which preserves booking history. Otherwise the event is deleted, and its remaining **cancelled** bookings are removed with it (`ON DELETE CASCADE`).

**Success: `200 OK`**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Errors**

| Status | When                                                 |
| :----- | :--------------------------------------------------- |
| `400`  | Invalid id, or the event has confirmed bookings      |
| `401`  | Missing or invalid token                             |
| `403`  | Caller is not an organizer, or not the event's owner |
| `404`  | Event not found                                      |

---

### Bookings

#### 8. Book Event Tickets

`POST /api/v1/bookings` · **Attendee or organizer**

```http
Authorization: Bearer <JWT_TOKEN>
```

**Request body**

| Field            | Type    | Rules                  |
| :--------------- | :------ | :--------------------- |
| `event_id`       | integer | Required, positive     |
| `tickets_booked` | integer | Required, at least `1` |

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Business rules** (checked in this order)

1. The event must exist, or the response is `404`.
2. Organizers cannot book their own events (`403`).
3. The event date must not have passed (`400`).
4. `available_seats` must be at least `tickets_booked` (`400`).
5. `total_price = tickets_booked × event.price`.
6. `available_seats` is decremented and the booking is saved with status `confirmed`. Both happen in one transaction.

**Success: `201 Created`**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Errors**

| Status | When                                                                    |
| :----- | :---------------------------------------------------------------------- |
| `400`  | Validation failure, insufficient seats, or the event has already passed |
| `401`  | Missing or invalid token                                                |
| `403`  | Organizer booking their own event                                       |
| `404`  | Event not found                                                         |

---

#### 9. Get My Bookings

`GET /api/v1/bookings` · **Any authenticated user**

```http
Authorization: Bearer <JWT_TOKEN>
```

Returns **only the caller's** bookings, newest first. No bookings returns `200` with `"data": []`.

**Success: `200 OK`**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

**Errors**

| Status | When                     |
| :----- | :----------------------- |
| `401`  | Missing or invalid token |

---

#### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` · **The user who owns the booking**

```http
Authorization: Bearer <JWT_TOKEN>
```

No request body.

**Business rules** (checked in this order)

1. The booking must exist (`404`) and belong to the caller (`403`).
2. It must not already be cancelled (`409`).
3. The event must not have started yet (`400`).
4. The status is set to `cancelled` and `tickets_booked` is added back to the event's `available_seats`. Both happen in one transaction.

**Success: `200 OK`**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Errors**

| Status | When                                         |
| :----- | :------------------------------------------- |
| `400`  | Invalid id, or the event has already started |
| `401`  | Missing or invalid token                     |
| `403`  | The booking belongs to another user          |
| `404`  | Booking not found                            |
| `409`  | Booking is already cancelled                 |

---

## 🚦 HTTP Status Codes

| Code                        | Meaning                                                                                                                                                        |
| :-------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `200 OK`                    | Successful `GET`, `PATCH` or `DELETE`                                                                                                                          |
| `201 Created`               | Resource created (`POST`)                                                                                                                                      |
| `400 Bad Request`           | Validation failure, invalid input or id, insufficient seats, event already passed, `total_seats` below tickets sold, or deletion blocked by confirmed bookings |
| `401 Unauthorized`          | Missing, malformed, expired or invalid token, or wrong login credentials                                                                                       |
| `403 Forbidden`             | Wrong role, not the owner of the resource, or an organizer booking their own event                                                                             |
| `404 Not Found`             | Event, booking or route does not exist                                                                                                                         |
| `409 Conflict`              | Email already registered, or booking already cancelled                                                                                                         |
| `500 Internal Server Error` | Unexpected server or database failure (no internal details exposed)                                                                                            |
