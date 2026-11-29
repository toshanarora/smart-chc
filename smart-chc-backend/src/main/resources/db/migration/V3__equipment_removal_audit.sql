ALTER TABLE equipment_listings
    ADD COLUMN removed_by uuid REFERENCES users(id),
    ADD COLUMN removed_at timestamptz,
    ADD COLUMN removal_reason text;

CREATE INDEX listings_removed_at_idx
    ON equipment_listings(removed_at DESC)
    WHERE removed_at IS NOT NULL;
