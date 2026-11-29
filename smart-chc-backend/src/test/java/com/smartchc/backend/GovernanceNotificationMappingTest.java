package com.smartchc.backend;

import com.smartchc.backend.administration.GovernanceController;
import com.smartchc.backend.identity.CurrentUserJwtAuthenticationConverter;
import com.smartchc.backend.notifications.NotificationController;
import com.smartchc.backend.notifications.NotificationService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {GovernanceController.class, NotificationController.class})
@Import(SecurityConfig.class)
@TestPropertySource(properties = {"app.jwt.secret=test-signing-key-with-at-least-32-bytes-long", "app.frontend-origin=http://localhost:5173"})
class GovernanceNotificationMappingTest {
    @Autowired private MockMvc mvc;
    @MockitoBean private JdbcTemplate db;
    @MockitoBean private NotificationService notifications;
    @MockitoBean private CurrentUserJwtAuthenticationConverter jwtConverter;

    @Test
    void governanceAndPaginatedNotificationListsRemainAvailableOnSeparateRoutes() throws Exception {
        UUID userId = UUID.randomUUID();
        when(db.queryForObject("SELECT id FROM users WHERE email=?", UUID.class, "farmer@example.test")).thenReturn(userId);
        when(db.queryForList("SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100", userId))
                .thenReturn(List.of(Map.of("type", "RENTAL_REQUEST")));
        when(notifications.notifications("farmer@example.test", 0, 20))
                .thenReturn(new NotificationService.NotificationPage(List.of(), 0, 20, 0, 0));
        var farmer = user("farmer@example.test").roles("FARMER");

        mvc.perform(get("/api/governance/notifications").with(farmer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].type").value("RENTAL_REQUEST"));
        mvc.perform(get("/api/notifications").with(SecurityMockMvcRequestPostProcessors.user("farmer@example.test").roles("FARMER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.totalItems").value(0));
    }

    @Test
    void governanceAndCurrentNotificationReadActionsRemainAvailableOnSeparateRoutes() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID notificationId = UUID.randomUUID();
        when(db.queryForObject("SELECT id FROM users WHERE email=?", UUID.class, "farmer@example.test")).thenReturn(userId);
        when(db.update("UPDATE notifications SET read_at=COALESCE(read_at,now()) WHERE id=? AND user_id=?", notificationId, userId)).thenReturn(1);
        when(db.queryForMap("SELECT * FROM notifications WHERE id=?", notificationId)).thenReturn(Map.of("id", notificationId));
        when(notifications.markRead("farmer@example.test", notificationId)).thenReturn(new NotificationService.NotificationView(
                notificationId, "EQUIPMENT_APPROVED", "Approved", "Available", UUID.randomUUID(), true, Instant.now(), Instant.now()));
        var farmer = SecurityMockMvcRequestPostProcessors.user("farmer@example.test").roles("FARMER");

        mvc.perform(patch("/api/governance/notifications/{id}/read", notificationId).with(farmer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(notificationId.toString()));
        mvc.perform(patch("/api/notifications/{id}/read", notificationId).with(farmer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.type").value("EQUIPMENT_APPROVED"))
                .andExpect(jsonPath("$.read").value(true));
    }
}
