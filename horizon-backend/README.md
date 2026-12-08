# Horizon Pass Backend

Spring Boot 3.4 + Java 21 + MySQL backend for Horizon Pass.

## Database tables

| Table         | Purpose |
|---------------|---------|
| `users`       | name, email, phone, age, **BCrypt-hashed password**, role |
| `events`      | catalog (movies, plays, resorts…) + TMDB image & trailer |
| `bookings`    | user bookings with seat list |
| `booked_seats`| **unique** (event, date, time, seat) — blocks double-booking |
| `payments`    | Razorpay orders / payment status |

## 1. MySQL Workbench setup

1. Open MySQL Workbench and connect to your local server.
2. Run:

```sql
CREATE DATABASE IF NOT EXISTS horizon_pass
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

3. Configure credentials as Windows user environment variables. The launcher
   reads these values automatically and does not prompt:

```powershell
[Environment]::SetEnvironmentVariable("DB_PASSWORD", "<mysql-password>", "User")
[Environment]::SetEnvironmentVariable("TMDB_API_KEY", "<tmdb-api-key>", "User")
[Environment]::SetEnvironmentVariable("RAZORPAY_KEY_ID", "<razorpay-test-key-id>", "User")
[Environment]::SetEnvironmentVariable("RAZORPAY_KEY_SECRET", "<razorpay-test-key-secret>", "User")
[Environment]::SetEnvironmentVariable("UNSPLASH_ACCESS_KEY", "<unsplash-access-key>", "User")
```

Create an Unsplash developer application to obtain its access key. The admin
event cover studio uses that key for photo search and stores only the Unsplash
image URL and attribution, never image bytes. Restart the launcher after
changing user environment variables.

For local development on Windows, double-click the **Horizon Passes Dev Servers**
desktop shortcut to start both frontend and backend. Run it again to stop both.
The database password is required; TMDB and Razorpay credentials are only needed
for their corresponding movie-media and payment features. Keep credentials out
of source control. The Razorpay secret stays on the backend and is never sent to
the browser.

Hibernate (`ddl-auto=update`) will create all tables automatically on first start.  
You can also run `src/main/resources/schema.sql` manually if you prefer.

## 2. Run the backend

```bash
cd horizon-backend
mvn spring-boot:run
```

The Windows desktop shortcut above starts the frontend as well.

Server: **http://localhost:8080**

Health check: `GET http://localhost:8080/api/health`

## 3. Seeded accounts

Seeded accounts are created only when the `dev` or `local` Spring profile is active.
Set `APP_SEED_ADMIN_PASSWORD` and `APP_SEED_DEMO_PASSWORD` before starting in development.

Passwords are stored as **BCrypt hashes**, never plain text.

## 4. API overview

### Auth
- `POST /api/auth/register` `{ name, email, password, phone?, age? }`
- `POST /api/auth/login` `{ email, password }` → `{ token, user }`
- `GET  /api/auth/me` (Bearer token)

### Events
- `GET    /api/events` / `?category=Movies`
- `GET    /api/events/{id}`
- `POST   /api/events` (admin) — auto-fills TMDB poster + trailer for Movies
- `PUT    /api/events/{id}` (admin)
- `DELETE /api/events/{id}` (admin)

### TMDB helpers
- `GET /api/tmdb/search?q=Dune`
- `GET /api/tmdb/movie/{tmdbId}`

### Bookings & seats
- `GET  /api/bookings/seats?eventId=1&date=2026-12-15&time=19:30`  
  → `{ takenSeats: ["A1","A2"] }`
- `POST /api/bookings` (auth)  
  ```json
  {
    "eventId": 1,
    "date": "2026-12-15",
    "time": "19:30",
    "tier": "Gold",
    "seats": ["A1", "A2"],
    "quantity": 2,
    "totalPrice": 900
  }
  ```
  If a seat is already in `booked_seats`, response is **409 Conflict** with message like  
  `Seat(s) already booked: A1`.
- `GET  /api/bookings` — your bookings (admin sees all)
- `DELETE /api/bookings/{id}` — cancel + free seats

### Payments
- `POST /api/payment/create-order` `{ amount, bookingId?, method? }`
- `POST /api/payment/confirm` `{ paymentId, razorpayOrderId, razorpayPaymentId, razorpaySignature }`
- `GET  /api/payment/my`

All protected routes need header:

```
Authorization: Bearer <token>
```

## 5. Frontend proxy

Your Vite config already proxies `/api` → `http://localhost:8080`.  
After login, store the JWT and send it on every request.

## 6. Seat double-booking flow

1. Frontend calls `GET /api/bookings/seats?...` and disables taken seats.
2. User selects free seats and submits booking.
3. Backend re-checks `booked_seats` inside a **transaction**.
4. Unique DB constraint `(event_id, show_date, show_time, seat_code)` is the final safety net.
5. On cancel, rows in `booked_seats` are deleted and ticket count is restored.
