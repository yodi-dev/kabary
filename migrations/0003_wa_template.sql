-- Migrasi Kabary v3: Custom template pesan broadcast WhatsApp per event
ALTER TABLE events ADD COLUMN wa_template TEXT;
