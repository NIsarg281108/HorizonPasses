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

3. Confirm username/password in `src/main/resources/application.properties`:

```properties
spring.datasource.username=root
spring.datasource.password=root@123
```

Change these if your MySQL root password is different.

Hibernate (`ddl-auto=update`) will create all tables automatically on first start.  
You can also run `src/main/resources/schema.sql` manually if you prefer.

## 2. Run the backend

```bash
cd horizon-backend
./mvnw spring-boot:run
# or: mvn spring-boot:run
```

Server: **http://localhost:8080**

Health check: `GET http://localhost:8080/api/health`

## 3. Seeded accounts

| Email                   | Password  | Role  |
|-------------------------|-----------|-------|
| admin@horizonpass.com   | admin123  | admin |
| demo@horizonpass.com    | demo1234  | user  |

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
