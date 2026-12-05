PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS salon_appointment_requests (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  salon_slug TEXT NOT NULL,
  salon_name TEXT NOT NULL,
  service_id TEXT NOT NULL,
  appointment_date TEXT NOT NULL,
  appointment_time TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EGP' CHECK (currency = 'EGP'),
  price_minor INTEGER NOT NULL CHECK (price_minor > 0),
  deposit_minor INTEGER NOT NULL CHECK (deposit_minor > 0 AND deposit_minor <= price_minor),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('wallet','instapay')),
  deposit_status TEXT NOT NULL DEFAULT 'pending' CHECK (deposit_status IN ('pending','paid','failed','refunded')),
  appointment_status TEXT NOT NULL DEFAULT 'requested' CHECK (appointment_status IN ('requested','confirmed','cancelled','completed')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(salon_slug, appointment_date, appointment_time)
);

CREATE INDEX IF NOT EXISTS idx_salon_appointments_customer
  ON salon_appointment_requests(customer_id, appointment_date, appointment_time);
