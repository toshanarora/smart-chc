package com.smartchc.backend.notifications;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class NotificationService {
    private static final String SELECT_FIELDS = "SELECT id,type,title,body AS message,equipment_id AS related_equipment_id,(read_at IS NOT NULL) AS is_read,created_at,read_at FROM notifications";
    private final JdbcTemplate db;

    public NotificationService(JdbcTemplate db) {
        this.db = db;
    }

    public NotificationPage notifications(String email, int page, int size) {
        validatePage(page, size);
        UUID userId = userId(email);
        long totalItems = db.queryForObject("SELECT count(*) FROM notifications WHERE user_id=?", Long.class, userId);
        long offset = (long) page * size;
        List<NotificationView> items = db.query(SELECT_FIELDS + " WHERE user_id=? ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?",
                NotificationView.MAPPER, userId, size, offset);
        long totalPages = totalItems / size + (totalItems % size == 0 ? 0 : 1);
        return new NotificationPage(items, page, size, totalItems, totalPages);
    }

    public UnreadCount unreadCount(String email) {
        long count = db.queryForObject("SELECT count(*) FROM notifications WHERE user_id=? AND read_at IS NULL", Long.class, userId(email));
        return new UnreadCount(count);
    }

    @Transactional
    public NotificationView markRead(String email, UUID notificationId) {
        UUID userId = userId(email);
        int updated = db.update("UPDATE notifications SET read_at=COALESCE(read_at,now()) WHERE id=? AND user_id=?", notificationId, userId);
        if (updated == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found");
        return db.queryForObject(SELECT_FIELDS + " WHERE id=? AND user_id=?", NotificationView.MAPPER, notificationId, userId);
    }

    @Transactional
    public ReadAllResult markAllRead(String email) {
        int updated = db.update("UPDATE notifications SET read_at=now() WHERE user_id=? AND read_at IS NULL", userId(email));
        return new ReadAllResult(updated);
    }

    private UUID userId(String email) {
        return db.queryForObject("SELECT id FROM users WHERE email=?", UUID.class, email);
    }

    private void validatePage(int page, int size) {
        if (page < 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "page must be zero or greater");
        if (size < 1 || size > 50) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "size must be between 1 and 50");
    }

    public record NotificationView(UUID id, String type, String title, String message, UUID relatedEquipmentId,
                                   boolean read, Instant createdAt, Instant readAt) {
        static final org.springframework.jdbc.core.RowMapper<NotificationView> MAPPER = (rs, rowNum) -> new NotificationView(
                rs.getObject("id", UUID.class), rs.getString("type"), rs.getString("title"), rs.getString("message"),
                rs.getObject("related_equipment_id", UUID.class), rs.getBoolean("is_read"),
                rs.getTimestamp("created_at").toInstant(), rs.getTimestamp("read_at") == null ? null : rs.getTimestamp("read_at").toInstant());
    }

    public record NotificationPage(List<NotificationView> items, int currentPage, int pageSize, long totalItems, long totalPages) {}
    public record UnreadCount(long unreadCount) {}
    public record ReadAllResult(int updatedCount) {}
}
