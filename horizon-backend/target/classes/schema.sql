-- Optional reference schema (Hibernate ddl-auto=update also creates these).
-- Run in MySQL Workbench if you prefer manual control.

CREATE DATABASE IF NOT EXISTS horizon_pass
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE horizon_pass;

-- USERS
CREATE TABLE IF NOT EXISTS users (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(120)  NOT NULL,
    email         VARCHAR(160)  NOT NULL UNIQUE,
    password      VARCHAR(255)  NOT NULL,   -- BCrypt hash
    phone         VARCHAR(30),
    age           INT,
    role          VARCHAR(20)   NOT NULL DEFAULT 'user',
    created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- EVENTS
CREATE TABLE IF NOT EXISTS events (
    id                 BIGINT AUTO_INCREMENT PRIMARY KEY,
    title              VARCHAR(200)  NOT NULL,
    category           VARCHAR(60)   NOT NULL,
    description        TEXT,
    event_date         DATE,
    event_time         VARCHAR(20),
    venue              VARCHAR(200),
    price              DECIMAL(10,2),
    total_tickets      INT,
    available_tickets  INT,
    image_url          VARCHAR(1000),
    trailer_url        VARCHAR(1000),
    tmdb_id            INT,
    showtimes          TEXT,
    room_types         TEXT,
    facilities         TEXT,
    created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- BOOKINGS
CREATE TABLE IF NOT EXISTS bookings (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id       BIGINT       NOT NULL,
    event_id      BIGINT       NOT NULL,
    show_date     VARCHAR(20),
    show_time     VARCHAR(20),
    tier          VARCHAR(40),
    seats         VARCHAR(400),          -- e.g. "A1,A2,A3"
    quantity      INT          NOT NULL,
    total_price   DECIMAL(10,2) NOT NULL,
    coupon_code   VARCHAR(40),
    status        VARCHAR(20)  NOT NULL DEFAULT 'confirmed',
    barcode       VARCHAR(60),
    booking_date  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_booking_user  FOREIGN KEY (user_id)  REFERENCES users(id),
    CONSTRAINT fk_booking_event FOREIGN KEY (event_id) REFERENCES events(id)
);

CREATE TABLE IF NOT EXISTS booking_add_ons (
    booking_id BIGINT       NOT NULL,
    item_id    VARCHAR(20)  NOT NULL,
    name       VARCHAR(120) NOT NULL,
    category   VARCHAR(40),
    quantity   INT          NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (booking_id, item_id),
    CONSTRAINT fk_add_on_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);

-- BOOKED SEATS (unique constraint prevents double-booking)
CREATE TABLE IF NOT EXISTS booked_seats (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    event_id    BIGINT       NOT NULL,
    show_date   VARCHAR(20)  NOT NULL,
    show_time   VARCHAR(20)  NOT NULL,
    seat_code   VARCHAR(20)  NOT NULL,
    booking_id  BIGINT       NOT NULL,
    CONSTRAINT uq_seat UNIQUE (event_id, show_date, show_time, seat_code),
    CONSTRAINT fk_seat_event   FOREIGN KEY (event_id)   REFERENCES events(id),
    CONSTRAINT fk_seat_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);

-- PAYMENTS
CREATE TABLE IF NOT EXISTS payments (
    id                   BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_id           BIGINT,
    user_id              BIGINT       NOT NULL,
    amount               DECIMAL(10,2) NOT NULL,
    currency             VARCHAR(10)  NOT NULL DEFAULT 'INR',
    method               VARCHAR(30),
    status               VARCHAR(30)  NOT NULL DEFAULT 'pending',
    razorpay_order_id    VARCHAR(100),
    razorpay_payment_id  VARCHAR(100),
    razorpay_signature   VARCHAR(255),
    created_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           DATETIME,
    CONSTRAINT fk_payment_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
    CONSTRAINT fk_payment_user    FOREIGN KEY (user_id)    REFERENCES users(id)
);
