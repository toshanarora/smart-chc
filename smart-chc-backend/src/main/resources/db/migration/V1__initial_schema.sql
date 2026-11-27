CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email varchar(320) NOT NULL UNIQUE,
 phone varchar(20) UNIQUE, password_hash text NOT NULL,
 status varchar(24) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','SUSPENDED','CLOSED')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE roles (id smallserial PRIMARY KEY, code varchar(20) NOT NULL UNIQUE CHECK (code IN ('FARMER','ADMIN')));
INSERT INTO roles(code) VALUES ('FARMER'), ('ADMIN');
CREATE TABLE user_roles (user_id uuid NOT NULL REFERENCES users(id), role_id smallint NOT NULL REFERENCES roles(id), PRIMARY KEY(user_id, role_id));
CREATE TABLE farmer_profiles (user_id uuid PRIMARY KEY REFERENCES users(id), display_name varchar(120) NOT NULL, about text, preferred_language varchar(12), profile_image_key text);
CREATE TABLE farmer_addresses (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id), label varchar(40),
 line1 varchar(200) NOT NULL, line2 varchar(200), village_town varchar(120) NOT NULL, district varchar(120) NOT NULL,
 state varchar(120) NOT NULL, postal_code varchar(20), country_code char(2) NOT NULL DEFAULT 'IN',
 latitude numeric(9,6), longitude numeric(9,6), is_default boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
 CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
);
CREATE UNIQUE INDEX one_default_address_per_user ON farmer_addresses(user_id) WHERE is_default;
CREATE TABLE equipment_categories (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name varchar(100) NOT NULL UNIQUE, slug varchar(120) NOT NULL UNIQUE, active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0);
INSERT INTO equipment_categories(name,slug,sort_order) VALUES ('Tractors','tractors',1),('Harvesters','harvesters',2),('Rotavators','rotavators',3),('Seed Drills','seed-drills',4),('Sprayers','sprayers',5),('Threshers','threshers',6),('Other equipment','other-equipment',7);
CREATE TABLE equipment_listings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_user_id uuid NOT NULL REFERENCES users(id), category_id uuid NOT NULL REFERENCES equipment_categories(id), address_id uuid REFERENCES farmer_addresses(id),
 title varchar(160) NOT NULL, description text, brand varchar(100), model varchar(100), year smallint,
 condition varchar(24) NOT NULL CHECK (condition IN ('NEW','EXCELLENT','GOOD','FAIR')),
 specifications jsonb NOT NULL DEFAULT '{}'::jsonb, rate_amount numeric(12,2) NOT NULL CHECK (rate_amount > 0), rate_unit varchar(16) NOT NULL DEFAULT 'DAY' CHECK (rate_unit = 'DAY'), currency char(3) NOT NULL DEFAULT 'INR',
 operator_available boolean NOT NULL DEFAULT false, delivery_available boolean NOT NULL DEFAULT false,
 status varchar(24) NOT NULL DEFAULT 'PENDING_REVIEW' CHECK (status IN ('DRAFT','PENDING_REVIEW','ACTIVE','REJECTED','PAUSED','REMOVED')),
 moderation_note text, reviewed_by uuid REFERENCES users(id), reviewed_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), CHECK(year IS NULL OR year BETWEEN 1900 AND 2200)
);
CREATE INDEX listings_search_idx ON equipment_listings(status,category_id);
CREATE INDEX listings_owner_idx ON equipment_listings(owner_user_id,status);
CREATE TABLE equipment_images (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), equipment_id uuid NOT NULL REFERENCES equipment_listings(id) ON DELETE CASCADE, storage_key text NOT NULL, alt_text varchar(250), display_order smallint NOT NULL DEFAULT 0, is_primary boolean NOT NULL DEFAULT false, UNIQUE(equipment_id,display_order));
CREATE UNIQUE INDEX one_primary_image_per_listing ON equipment_images(equipment_id) WHERE is_primary;
CREATE TABLE equipment_blocked_periods (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), equipment_id uuid NOT NULL REFERENCES equipment_listings(id), start_date date NOT NULL, end_date date NOT NULL, reason varchar(24) NOT NULL CHECK(reason IN ('MAINTENANCE','OWNER_UNAVAILABLE','OTHER')), note text, created_by uuid NOT NULL REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), CHECK(end_date >= start_date));
CREATE INDEX blocked_periods_dates_idx ON equipment_blocked_periods(equipment_id,start_date,end_date);
CREATE TABLE rental_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), equipment_id uuid NOT NULL REFERENCES equipment_listings(id), renter_user_id uuid NOT NULL REFERENCES users(id),
 start_date date NOT NULL, end_date date NOT NULL, status varchar(24) NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','APPROVED','REJECTED','CANCELLED','EXPIRED')),
 message text, quoted_rate numeric(12,2) NOT NULL CHECK(quoted_rate > 0), quoted_total numeric(12,2) NOT NULL CHECK(quoted_total > 0), currency char(3) NOT NULL DEFAULT 'INR',
 responded_by uuid REFERENCES users(id), responded_at timestamptz, decision_note text, expires_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), CHECK(end_date >= start_date));
CREATE INDEX rental_requests_equipment_status_dates_idx ON rental_requests(equipment_id,status,start_date,end_date);
CREATE TABLE rentals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), request_id uuid NOT NULL UNIQUE REFERENCES rental_requests(id), equipment_id uuid NOT NULL REFERENCES equipment_listings(id),
 owner_user_id uuid NOT NULL REFERENCES users(id), renter_user_id uuid NOT NULL REFERENCES users(id), start_date date NOT NULL, planned_end_date date NOT NULL,
 actual_returned_at timestamptz, status varchar(20) NOT NULL DEFAULT 'SCHEDULED' CHECK(status IN ('SCHEDULED','ACTIVE','COMPLETED','CANCELLED')),
 agreed_rate numeric(12,2) NOT NULL CHECK(agreed_rate > 0), agreed_total numeric(12,2) NOT NULL CHECK(agreed_total > 0), currency char(3) NOT NULL DEFAULT 'INR',
 completed_at timestamptz, cancellation_reason text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), CHECK(planned_end_date >= start_date));
CREATE INDEX rentals_equipment_status_dates_idx ON rentals(equipment_id,status,start_date,planned_end_date);
CREATE INDEX rentals_owner_idx ON rentals(owner_user_id,status);
CREATE INDEX rentals_renter_idx ON rentals(renter_user_id,status);
ALTER TABLE rentals ADD CONSTRAINT no_overlapping_confirmed_rentals EXCLUDE USING gist (equipment_id WITH =, daterange(start_date, planned_end_date + 1, '[)') WITH &&) WHERE (status IN ('SCHEDULED','ACTIVE'));
CREATE TABLE rental_extensions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), rental_id uuid NOT NULL REFERENCES rentals(id), requested_by uuid NOT NULL REFERENCES users(id), old_end_date date NOT NULL, requested_end_date date NOT NULL, status varchar(20) NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','APPROVED','REJECTED','CANCELLED')), requested_at timestamptz NOT NULL DEFAULT now(), decided_by uuid REFERENCES users(id), decided_at timestamptz, decision_note text, additional_amount numeric(12,2) CHECK(additional_amount IS NULL OR additional_amount >= 0), CHECK(requested_end_date > old_end_date));
CREATE UNIQUE INDEX one_pending_extension_per_rental ON rental_extensions(rental_id) WHERE status='PENDING';
CREATE TABLE rental_condition_records (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), rental_id uuid NOT NULL REFERENCES rentals(id), record_type varchar(16) NOT NULL CHECK(record_type IN ('HANDOVER','RETURN')), recorded_by uuid NOT NULL REFERENCES users(id), recorded_at timestamptz NOT NULL DEFAULT now(), condition_notes text, meter_reading numeric(12,2), fuel_level_percent smallint CHECK(fuel_level_percent BETWEEN 0 AND 100), acknowledged_by uuid REFERENCES users(id), acknowledged_at timestamptz, UNIQUE(rental_id,record_type));
CREATE TABLE reviews (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), rental_id uuid NOT NULL REFERENCES rentals(id), author_user_id uuid NOT NULL REFERENCES users(id), subject_user_id uuid NOT NULL REFERENCES users(id), equipment_id uuid NOT NULL REFERENCES equipment_listings(id), rating smallint NOT NULL CHECK(rating BETWEEN 1 AND 5), comment text, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(rental_id,author_user_id));
CREATE TABLE complaints (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), rental_id uuid REFERENCES rentals(id), opened_by uuid NOT NULL REFERENCES users(id), against_user_id uuid REFERENCES users(id), category varchar(32) NOT NULL, description text NOT NULL, status varchar(20) NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN','UNDER_REVIEW','RESOLVED','DISMISSED')), assigned_admin_id uuid REFERENCES users(id), resolution text, created_at timestamptz NOT NULL DEFAULT now(), resolved_at timestamptz);
CREATE INDEX complaints_status_created_idx ON complaints(status,created_at);
CREATE TABLE notifications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id), type varchar(48) NOT NULL, title varchar(160) NOT NULL, body text, resource_type varchar(32), resource_id uuid, created_at timestamptz NOT NULL DEFAULT now(), read_at timestamptz);
CREATE INDEX notifications_user_created_idx ON notifications(user_id,created_at DESC);
CREATE TABLE admin_audit_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor_user_id uuid NOT NULL REFERENCES users(id), action varchar(80) NOT NULL, entity_type varchar(64) NOT NULL, entity_id uuid NOT NULL, reason text, before_data jsonb, after_data jsonb, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX audit_entity_created_idx ON admin_audit_logs(entity_type,entity_id,created_at DESC);
CREATE INDEX audit_actor_created_idx ON admin_audit_logs(actor_user_id,created_at DESC);
