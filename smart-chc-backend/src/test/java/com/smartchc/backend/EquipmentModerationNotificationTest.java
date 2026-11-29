package com.smartchc.backend;

import com.smartchc.backend.catalog.EquipmentModerationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class EquipmentModerationNotificationTest {
    private final JdbcTemplate db = mock(JdbcTemplate.class);
    private final EquipmentModerationService service = new EquipmentModerationService(db);
    private final UUID adminId = UUID.randomUUID();
    private final UUID ownerId = UUID.randomUUID();
    private final UUID equipmentId = UUID.randomUUID();
    private final String adminEmail = "reviewer@example.test";

    @BeforeEach
    void pendingListing() {
        when(db.queryForObject("SELECT id FROM users WHERE email=?", UUID.class, adminEmail)).thenReturn(adminId);
        doReturn(Map.of("id", equipmentId, "owner_user_id", ownerId, "title", "Field Tractor", "status", "PENDING_REVIEW", "moderation_note", ""))
                .when(db).queryForMap(contains("FOR UPDATE"), any(Object[].class));
        when(db.update(startsWith("UPDATE equipment_listings"), any(Object[].class))).thenReturn(1);
        when(db.update(startsWith("INSERT INTO admin_audit_logs"), any(Object[].class))).thenReturn(1);
        when(db.update(startsWith("INSERT INTO notifications"), any(Object[].class))).thenReturn(1);
        doReturn(Map.of("id", equipmentId, "status", "ACTIVE"))
                .when(db).queryForMap(eq("SELECT * FROM equipment_listings WHERE id=?"), any(Object[].class));
    }

    @Test
    void approvalNotifiesDatabaseOwnerWithMarketplaceMessage() {
        service.moderate(equipmentId, true, null, adminEmail);

        ArgumentCaptor<Object[]> args = ArgumentCaptor.forClass(Object[].class);
        verify(db).update(startsWith("INSERT INTO notifications"), args.capture());
        assertEquals(ownerId, args.getValue()[0]);
        assertEquals("EQUIPMENT_APPROVED", args.getValue()[1]);
        assertTrue(args.getValue()[3].toString().contains("available in the marketplace"));
        assertEquals(equipmentId, args.getValue()[5]);
        assertEquals(equipmentId, args.getValue()[6]);
    }

    @Test
    void rejectionNotifiesDatabaseOwnerWithReason() {
        service.moderate(equipmentId, false, "Missing safety guard", adminEmail);

        ArgumentCaptor<Object[]> args = ArgumentCaptor.forClass(Object[].class);
        verify(db).update(startsWith("INSERT INTO notifications"), args.capture());
        assertEquals(ownerId, args.getValue()[0]);
        assertEquals("EQUIPMENT_REJECTED", args.getValue()[1]);
        assertTrue(args.getValue()[3].toString().contains("Reason: Missing safety guard"));
        assertEquals(equipmentId, args.getValue()[5]);
    }

    @Test
    void alreadyModeratedListingCannotCreateDuplicateNotification() {
        doReturn(Map.of("id", equipmentId, "owner_user_id", ownerId, "title", "Field Tractor", "status", "ACTIVE", "moderation_note", ""))
                .when(db).queryForMap(contains("FOR UPDATE"), any(Object[].class));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.moderate(equipmentId, true, null, adminEmail));

        assertEquals(409, exception.getStatusCode().value());
        verify(db, never()).update(startsWith("INSERT INTO notifications"), any(Object[].class));
    }

    @Test
    void rejectionRequiresNonBlankReason() {
        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.moderate(equipmentId, false, "  ", adminEmail));

        assertEquals(400, exception.getStatusCode().value());
        verifyNoInteractions(db);
    }
}
