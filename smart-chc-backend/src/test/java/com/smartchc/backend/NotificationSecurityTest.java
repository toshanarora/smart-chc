package com.smartchc.backend;

import com.smartchc.backend.identity.CurrentUserJwtAuthenticationConverter;
import com.smartchc.backend.notifications.NotificationController;
import com.smartchc.backend.notifications.NotificationService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import java.util.List;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = NotificationController.class)
@Import(SecurityConfig.class)
@TestPropertySource(properties = {"app.jwt.secret=test-signing-key-with-at-least-32-bytes-long", "app.frontend-origin=http://localhost:5173"})
class NotificationSecurityTest {
    @Autowired private MockMvc mvc;
    @MockitoBean private NotificationService notifications;
    @MockitoBean private CurrentUserJwtAuthenticationConverter jwtConverter;

    @Test
    void unauthenticatedNotificationRequestsAreBlocked() throws Exception {
        mvc.perform(get("/api/notifications")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/notifications/unread-count")).andExpect(status().isUnauthorized());
        mvc.perform(patch("/api/notifications/read-all")).andExpect(status().isUnauthorized());
    }

    @Test
    void authenticatedFarmerCanReadOwnNotificationsWithoutAdminRole() throws Exception {
        when(notifications.notifications(eq("farmer@example.test"), eq(0), eq(20)))
                .thenReturn(new NotificationService.NotificationPage(List.of(), 0, 20, 0, 0));

        mvc.perform(get("/api/notifications").with(SecurityMockMvcRequestPostProcessors.user("farmer@example.test").roles("FARMER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.totalItems").value(0));
    }
}
