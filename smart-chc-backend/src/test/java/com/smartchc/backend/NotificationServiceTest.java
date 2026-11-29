package com.smartchc.backend;

import com.smartchc.backend.notifications.NotificationService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class NotificationServiceTest {
    private final JdbcTemplate db = mock(JdbcTemplate.class);
    private final NotificationService service = new NotificationService(db);
    private final UUID userId = UUID.randomUUID();
    private final UUID notificationId = UUID.randomUUID();
    private final String email = "farmer@example.test";

    @Test
    void markReadScopesUpdateAndReloadToAuthenticatedUser() {
        stubUserId();
        NotificationService.NotificationView expected = new NotificationService.NotificationView(notificationId,
                "EQUIPMENT_APPROVED", "Approved", "Available now", UUID.randomUUID(), true, Instant.now(), Instant.now());
        when(db.update(contains("UPDATE notifications SET read_at=COALESCE"), any(Object[].class))).thenReturn(1);
        doReturn(expected).when(db).queryForObject(contains("WHERE id=? AND user_id=?"), any(RowMapper.class), any(Object[].class));

        var actual = service.markRead(email, notificationId);

        assertEquals(expected, actual);
        ArgumentCaptor<Object[]> updateArgs = ArgumentCaptor.forClass(Object[].class);
        verify(db).update(contains("WHERE id=? AND user_id=?"), updateArgs.capture());
        assertArrayEquals(new Object[]{notificationId, userId}, updateArgs.getValue());
        ArgumentCaptor<Object[]> selectArgs = ArgumentCaptor.forClass(Object[].class);
        verify(db).queryForObject(contains("WHERE id=? AND user_id=?"), any(RowMapper.class), selectArgs.capture());
        assertArrayEquals(new Object[]{notificationId, userId}, selectArgs.getValue());
    }

    @Test
    void notificationOwnedByAnotherUserIsNotFoundAndNotMarkedRead() {
        stubUserId();
        when(db.update(contains("UPDATE notifications SET read_at=COALESCE"), any(Object[].class))).thenReturn(0);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> service.markRead(email, notificationId));

        assertEquals(404, exception.getStatusCode().value());
        ArgumentCaptor<Object[]> args = ArgumentCaptor.forClass(Object[].class);
        verify(db).update(contains("WHERE id=? AND user_id=?"), args.capture());
        assertArrayEquals(new Object[]{notificationId, userId}, args.getValue());
        verify(db, never()).queryForObject(contains("SELECT id,type"), any(RowMapper.class), any(Object[].class));
    }

    @Test
    void readAllUpdatesOnlyCurrentUsersUnreadNotifications() {
        stubUserId();
        when(db.update(contains("UPDATE notifications SET read_at=now()"), any(Object[].class))).thenReturn(3);

        var result = service.markAllRead(email);

        assertEquals(3, result.updatedCount());
        ArgumentCaptor<Object[]> args = ArgumentCaptor.forClass(Object[].class);
        verify(db).update(contains("WHERE user_id=? AND read_at IS NULL"), args.capture());
        assertArrayEquals(new Object[]{userId}, args.getValue());
    }

    private void stubUserId() {
        when(db.queryForObject("SELECT id FROM users WHERE email=?", UUID.class, email)).thenReturn(userId);
    }
}
