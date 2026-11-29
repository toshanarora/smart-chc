ALTER TABLE notifications
    ADD COLUMN equipment_id uuid REFERENCES equipment_listings(id) ON DELETE CASCADE,
    ADD CONSTRAINT notifications_type_code CHECK (type ~ '^[A-Z][A-Z0-9_]*$');

CREATE INDEX notifications_equipment_idx
    ON notifications(equipment_id, created_at DESC)
    WHERE equipment_id IS NOT NULL;

CREATE INDEX notifications_user_unread_idx
    ON notifications(user_id, created_at DESC)
    WHERE read_at IS NULL;
