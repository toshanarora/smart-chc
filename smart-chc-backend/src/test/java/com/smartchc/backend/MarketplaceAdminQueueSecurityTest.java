package com.smartchc.backend;

import com.smartchc.backend.catalog.MarketplaceController;
import com.smartchc.backend.catalog.EquipmentModerationService;
import com.smartchc.backend.identity.CurrentUserJwtAuthenticationConverter;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.MediaType;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers=MarketplaceController.class)
@Import(SecurityConfig.class)
@TestPropertySource(properties={"app.jwt.secret=test-signing-key-with-at-least-32-bytes-long","app.frontend-origin=http://localhost:5173"})
class MarketplaceAdminQueueSecurityTest {
    @Autowired private MockMvc mvc;
    @MockitoBean private JdbcTemplate db;
    @MockitoBean private EquipmentModerationService moderation;
    @MockitoBean private CurrentUserJwtAuthenticationConverter jwtConverter;

    @Test void pendingQueueRequiresAuthentication() throws Exception {
        mvc.perform(get("/api/admin/equipment/pending"))
                .andExpect(status().isUnauthorized());
    }

    @Test void farmerCannotReadPendingQueue() throws Exception {
        mvc.perform(get("/api/admin/equipment/pending")
                        .with(SecurityMockMvcRequestPostProcessors.user("farmer").roles("FARMER")))
                .andExpect(status().isForbidden());
    }

    @Test void adminCanReadPaginatedPendingQueue() throws Exception {
        when(db.queryForObject(anyString(),eq(Long.class))).thenReturn(0L);
        when(db.queryForList(anyString(),any(Object[].class))).thenReturn(List.of());

        mvc.perform(get("/api/admin/equipment/pending")
                        .with(SecurityMockMvcRequestPostProcessors.user("reviewer").roles("ADMIN"))
                        .param("page","2").param("size","10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.items").isEmpty())
                .andExpect(jsonPath("$.currentPage").value(2))
                .andExpect(jsonPath("$.pageSize").value(10))
                .andExpect(jsonPath("$.totalItems").value(0))
                .andExpect(jsonPath("$.totalPages").value(0));
    }

    @Test void adminCatalogRequiresAdminRole() throws Exception {
        mvc.perform(get("/api/admin/equipment"))
                .andExpect(status().isUnauthorized());

        mvc.perform(get("/api/admin/equipment")
                        .with(SecurityMockMvcRequestPostProcessors.user("farmer").roles("FARMER")))
                .andExpect(status().isForbidden());

        when(db.queryForObject(anyString(),eq(Long.class),any(),any())).thenReturn(0L);
        when(db.queryForList(anyString(),any(Object[].class))).thenReturn(List.of());
        mvc.perform(get("/api/admin/equipment")
                        .with(SecurityMockMvcRequestPostProcessors.user("reviewer").roles("ADMIN"))
                        .param("status","ACTIVE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray());
    }

    @Test void removeListingRequiresAdminAndValidReason() throws Exception {
        UUID id = UUID.randomUUID();

        mvc.perform(post("/api/admin/equipment/{id}/remove", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Fraudulent listing\"}"))
                .andExpect(status().isUnauthorized());

        mvc.perform(post("/api/admin/equipment/{id}/remove", id)
                        .with(SecurityMockMvcRequestPostProcessors.user("farmer").roles("FARMER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Fraudulent listing\"}"))
                .andExpect(status().isForbidden());

        mvc.perform(post("/api/admin/equipment/{id}/remove", id)
                        .with(SecurityMockMvcRequestPostProcessors.user("reviewer").roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"   \"}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(moderation);

        when(moderation.removeListing(id, "Policy violation", "reviewer"))
                .thenReturn(Map.of("id", id.toString(), "status", "REMOVED"));

        mvc.perform(post("/api/admin/equipment/{id}/remove", id)
                        .with(SecurityMockMvcRequestPostProcessors.user("reviewer").roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Policy violation\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REMOVED"));
    }
}
