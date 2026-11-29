package com.smartchc.backend;

import com.smartchc.backend.catalog.EquipmentModerationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class EquipmentRemovalTest {
    private final JdbcTemplate db = mock(JdbcTemplate.class);
    private final EquipmentModerationService service = new EquipmentModerationService(db);
    private final UUID adminId = UUID.randomUUID();
    private final UUID ownerId = UUID.randomUUID();
    private final UUID equipmentId = UUID.randomUUID();
    private final String adminEmail = "admin@example.test";

    @BeforeEach
    void setupActiveListing() {
        when(db.queryForObject("SELECT id FROM users WHERE email=?", UUID.class, adminEmail)).thenReturn(adminId);
        doReturn(Map.of(
                "id", equipmentId,
                "owner_user_id", ownerId,
                "title", "Mahindra 575 DI",
                "status", "ACTIVE",
                "moderation_note", "Approved earlier"
        )).when(db).queryForMap(contains("FOR UPDATE"), any(Object[].class));
        when(db.update(startsWith("UPDATE equipment_listings"), any(Object[].class))).thenReturn(1);
        when(db.update(startsWith("INSERT INTO admin_audit_logs"), any(Object[].class))).thenReturn(1);
        when(db.update(startsWith("INSERT INTO notifications"), any(Object[].class))).thenReturn(1);
        doReturn(Map.of("id", equipmentId, "status", "REMOVED", "removal_reason", "Duplicate listing"))
                .when(db).queryForMap(eq("SELECT * FROM equipment_listings WHERE id=?"), any(Object[].class));
    }

    @Test
    void removingActiveListingSoftDeletesLogsAuditAndNotifiesOwner() {
        Map<String, Object> result = service.removeListing(equipmentId, "  Duplicate fraudulent listing  ", adminEmail);

        assertEquals("REMOVED", result.get("status"));

        ArgumentCaptor<Object[]> updateArgs = ArgumentCaptor.forClass(Object[].class);
        verify(db).update(contains("status='REMOVED'"), updateArgs.capture());
        assertEquals(adminId, updateArgs.getValue()[0]);
        assertEquals("Duplicate fraudulent listing", updateArgs.getValue()[1]);
        assertEquals(equipmentId, updateArgs.getValue()[2]);

        ArgumentCaptor<Object[]> auditArgs = ArgumentCaptor.forClass(Object[].class);
        verify(db).update(startsWith("INSERT INTO admin_audit_logs"), auditArgs.capture());
        assertEquals(adminId, auditArgs.getValue()[0]);
        assertEquals("LISTING_REMOVED", auditArgs.getValue()[1]);
        assertEquals("equipment_listings", auditArgs.getValue()[2]);
        assertEquals(equipmentId, auditArgs.getValue()[3]);
        assertEquals("Duplicate fraudulent listing", auditArgs.getValue()[4]);

        ArgumentCaptor<Object[]> notifArgs = ArgumentCaptor.forClass(Object[].class);
        verify(db).update(startsWith("INSERT INTO notifications"), notifArgs.capture());
        assertEquals(ownerId, notifArgs.getValue()[0]);
        assertEquals("EQUIPMENT_REMOVED", notifArgs.getValue()[1]);
        assertEquals("Equipment Listing Removed", notifArgs.getValue()[2]);
        String message = notifArgs.getValue()[3].toString();
        assertTrue(message.contains("Mahindra 575 DI"));
        assertTrue(message.contains("Reason: Duplicate fraudulent listing"));
        assertEquals("equipment_listing", notifArgs.getValue()[4]);
        assertEquals(equipmentId, notifArgs.getValue()[5]);
        assertEquals(equipmentId, notifArgs.getValue()[6]);
    }

    @Test
    void alreadyRemovedListingReturnsConflictWithoutDuplicateNotification() {
        doReturn(Map.of(
                "id", equipmentId,
                "owner_user_id", ownerId,
                "title", "Mahindra 575 DI",
                "status", "REMOVED",
                "moderation_note", ""
        )).when(db).queryForMap(contains("FOR UPDATE"), any(Object[].class));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.removeListing(equipmentId, "Policy violation", adminEmail));

        assertEquals(409, ex.getStatusCode().value());
        verify(db, never()).update(startsWith("UPDATE equipment_listings"), any(Object[].class));
        verify(db, never()).update(startsWith("INSERT INTO admin_audit_logs"), any(Object[].class));
        verify(db, never()).update(startsWith("INSERT INTO notifications"), any(Object[].class));
    }

    @Test
    void missingListingReturnsNotFound() {
        when(db.queryForMap(contains("FOR UPDATE"), any(Object[].class)))
                .thenThrow(new EmptyResultDataAccessException(1));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.removeListing(equipmentId, "Policy violation", adminEmail));

        assertEquals(404, ex.getStatusCode().value());
        verify(db, never()).update(startsWith("INSERT INTO notifications"), any(Object[].class));
    }

    @Test
    void blankRemovalReasonIsRejectedBeforeDatabaseAccess() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.removeListing(equipmentId, "   ", adminEmail));

        assertEquals(400, ex.getStatusCode().value());
        verifyNoInteractions(db);
    }
}
