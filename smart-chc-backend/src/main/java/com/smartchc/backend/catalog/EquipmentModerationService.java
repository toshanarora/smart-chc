package com.smartchc.backend.catalog;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.UUID;

@Service
public class EquipmentModerationService {
    private final JdbcTemplate db;

    public EquipmentModerationService(JdbcTemplate db) {
        this.db = db;
    }

    @Transactional
    public Map<String, Object> moderate(UUID equipmentId, boolean approved, String note, String adminEmail) {
        if (!approved && (note == null || note.isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A rejection reason is required");
        }

        UUID adminId = userId(adminEmail);
        Map<String, Object> listing;
        try {
            listing = db.queryForMap("SELECT id,owner_user_id,title,status,moderation_note FROM equipment_listings WHERE id=? FOR UPDATE", equipmentId);
        } catch (org.springframework.dao.EmptyResultDataAccessException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipment listing not found");
        }

        if (!"PENDING_REVIEW".equals(listing.get("status"))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Listing is no longer pending moderation");
        }

        UUID ownerId = (UUID) listing.get("owner_user_id");
        String title = (String) listing.get("title");
        String status = approved ? "ACTIVE" : "REJECTED";
        int changed = db.update("UPDATE equipment_listings SET status=?,moderation_note=?,reviewed_by=?,reviewed_at=now(),updated_at=now() WHERE id=? AND status='PENDING_REVIEW'", status, note, adminId, equipmentId);
        if (changed != 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Listing is no longer pending moderation");
        }

        audit(adminId, "LISTING_" + status, equipmentId, note, listing, Map.of("status", status, "note", note == null ? "" : note));
        insertModerationNotification(ownerId, equipmentId, title, approved, note);
        return db.queryForMap("SELECT * FROM equipment_listings WHERE id=?", equipmentId);
    }

    @Transactional
    public Map<String, Object> removeListing(UUID equipmentId, String reason, String adminEmail) {
        if (reason == null || reason.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A removal reason is required");
        }
        String trimmedReason = reason.trim();
        UUID adminId = userId(adminEmail);

        Map<String, Object> listing;
        try {
            listing = db.queryForMap("SELECT id,owner_user_id,title,status,moderation_note FROM equipment_listings WHERE id=? FOR UPDATE", equipmentId);
        } catch (org.springframework.dao.EmptyResultDataAccessException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipment listing not found");
        }

        if ("REMOVED".equals(listing.get("status"))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Equipment listing has already been removed");
        }

        UUID ownerId = (UUID) listing.get("owner_user_id");
        String title = (String) listing.get("title");
        int changed = db.update(
                "UPDATE equipment_listings SET status='REMOVED',removed_by=?,removed_at=now(),removal_reason=?,updated_at=now() WHERE id=? AND status<>'REMOVED'",
                adminId, trimmedReason, equipmentId);
        if (changed != 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Equipment listing has already been removed");
        }

        audit(adminId, "LISTING_REMOVED", equipmentId, trimmedReason, listing,
                Map.of("status", "REMOVED", "removalReason", trimmedReason));
        insertRemovalNotification(ownerId, equipmentId, title, trimmedReason);
        return db.queryForMap("SELECT * FROM equipment_listings WHERE id=?", equipmentId);
    }

    private void insertRemovalNotification(UUID ownerId, UUID equipmentId, String title, String reason) {
        String safeTitle = (title == null || title.isBlank()) ? "Equipment listing" : title;
        String message = "Your equipment listing '" + safeTitle + "' has been removed by Smart CHC administration.\n\n"
                + "Reason: " + reason + "\n\n"
                + "If you believe this decision was made in error, please contact platform administration.";
        db.update("INSERT INTO notifications(user_id,type,title,body,resource_type,resource_id,equipment_id) VALUES(?,?,?,?,?,?,?)",
                ownerId, "EQUIPMENT_REMOVED", "Equipment Listing Removed", message, "equipment_listing", equipmentId, equipmentId);
    }

    private void insertModerationNotification(UUID ownerId, UUID equipmentId, String title, boolean approved, String note) {
        String notificationType = approved ? "EQUIPMENT_APPROVED" : "EQUIPMENT_REJECTED";
        String notificationTitle = approved ? "Equipment listing approved" : "Equipment listing rejected";
        String message = approved
                ? "Your equipment listing \"" + title + "\" has been approved and is now available in the marketplace."
                : "Your equipment listing \"" + title + "\" was rejected. Reason: " + note.trim();
        db.update("INSERT INTO notifications(user_id,type,title,body,resource_type,resource_id,equipment_id) VALUES(?,?,?,?,?,?,?)",
                ownerId, notificationType, notificationTitle, message, "equipment_listing", equipmentId, equipmentId);
    }

    private UUID userId(String email) {
        return db.queryForObject("SELECT id FROM users WHERE email=?", UUID.class, email);
    }

    private void audit(UUID actor, String action, UUID equipmentId, String reason, Object before, Object after) {
        db.update("INSERT INTO admin_audit_logs(actor_user_id,action,entity_type,entity_id,reason,before_data,after_data) VALUES(?,?,?,?,?,?::jsonb,?::jsonb)",
                actor, action, "equipment_listings", equipmentId, reason, asJson(before), asJson(after));
    }

    private String asJson(Object value) {
        try {
            return new ObjectMapper().writeValueAsString(value);
        } catch (Exception ex) {
            throw new IllegalArgumentException("Invalid moderation audit data", ex);
        }
    }
}
