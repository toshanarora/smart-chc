package com.smartchc.backend;

import com.smartchc.backend.catalog.EquipmentModerationService;
import com.smartchc.backend.catalog.MarketplaceController;
import com.smartchc.backend.identity.CurrentUserJwtAuthenticationConverter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.mockito.ArgumentCaptor;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = MarketplaceController.class)
@Import(SecurityConfig.class)
@TestPropertySource(properties = {"app.jwt.secret=test-signing-key-with-at-least-32-bytes-long", "app.frontend-origin=http://localhost:5173"})
class EquipmentResubmissionTest {
    private static final UUID OWNER = UUID.randomUUID();
    private static final UUID EQUIPMENT = UUID.randomUUID();
    private static final UUID CATEGORY = UUID.randomUUID();

    @Autowired private MockMvc mvc;
    @MockitoBean private JdbcTemplate db;
    @MockitoBean private EquipmentModerationService moderation;
    @MockitoBean private CurrentUserJwtAuthenticationConverter jwtConverter;

    @BeforeEach
    void setupOwnerAndCategory() {
        when(db.queryForObject(eq("SELECT id FROM users WHERE email=?"), eq(UUID.class), any(Object[].class))).thenReturn(OWNER);
        when(db.queryForObject(contains("equipment_categories"), eq(Boolean.class), any(Object[].class))).thenReturn(true);
    }

    @Test
    void ownerCanResubmitRejectedListingAndProtectedPayloadFieldsAreIgnored() throws Exception {
        doReturn(Map.of("id", EQUIPMENT, "owner_user_id", OWNER, "status", "REJECTED"))
                .when(db).queryForMap(eq("SELECT * FROM equipment_listings WHERE id=? AND owner_user_id=? FOR UPDATE"), any(Object[].class));
        when(db.update(startsWith("UPDATE equipment_listings SET category_id=?"), any(Object[].class))).thenReturn(1);
        doReturn(responseMap()).when(db).queryForMap(startsWith("SELECT e.id,e.title,e.description,c.name AS category"), any(Object[].class));

        mvc.perform(put("/api/equipment/{id}/resubmit", EQUIPMENT)
                        .with(SecurityMockMvcRequestPostProcessors.user("farmer@example.test").roles("FARMER"))
                        .contentType(APPLICATION_JSON).content(validRequestWithProtectedFields()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(EQUIPMENT.toString()))
                .andExpect(jsonPath("$.title").value("Corrected tractor"))
                .andExpect(jsonPath("$.status").value("PENDING_REVIEW"))
                .andExpect(jsonPath("$.ownerUserId").doesNotExist())
                .andExpect(jsonPath("$.moderationNote").doesNotExist());

        verify(db).queryForMap(eq("SELECT * FROM equipment_listings WHERE id=? AND owner_user_id=? FOR UPDATE"), any(Object[].class));
        ArgumentCaptor<String> sql = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<Object[]> values = ArgumentCaptor.forClass(Object[].class);
        verify(db).update(sql.capture(), values.capture());
        org.junit.jupiter.api.Assertions.assertTrue(sql.getValue().contains("status='PENDING_REVIEW'"));
        org.junit.jupiter.api.Assertions.assertTrue(sql.getValue().contains("moderation_note=NULL,reviewed_by=NULL,reviewed_at=NULL"));
        org.junit.jupiter.api.Assertions.assertTrue(sql.getValue().contains("owner_user_id=? AND status='REJECTED'"));
        org.junit.jupiter.api.Assertions.assertFalse(java.util.Arrays.asList(values.getValue()).contains("ACTIVE"));
        verify(db, never()).update(startsWith("INSERT INTO notifications"), any(Object[].class));
    }

    @Test
    void nonOwnerCannotResubmitListing() throws Exception {
        doThrow(new EmptyResultDataAccessException(1))
                .when(db).queryForMap(eq("SELECT * FROM equipment_listings WHERE id=? AND owner_user_id=? FOR UPDATE"), any(Object[].class));

        mvc.perform(put("/api/equipment/{id}/resubmit", EQUIPMENT)
                        .with(SecurityMockMvcRequestPostProcessors.user("farmer@example.test").roles("FARMER"))
                        .contentType(APPLICATION_JSON).content(validRequest()))
                .andExpect(status().isNotFound());

        verify(db, never()).update(startsWith("UPDATE equipment_listings"), any(Object[].class));
    }

    @Test
    void listingOutsideRejectedStateCannotBeResubmitted() throws Exception {
        doReturn(Map.of("id", EQUIPMENT, "owner_user_id", OWNER, "status", "ACTIVE"))
                .when(db).queryForMap(eq("SELECT * FROM equipment_listings WHERE id=? AND owner_user_id=? FOR UPDATE"), any(Object[].class));

        mvc.perform(put("/api/equipment/{id}/resubmit", EQUIPMENT)
                        .with(SecurityMockMvcRequestPostProcessors.user("farmer@example.test").roles("FARMER"))
                        .contentType(APPLICATION_JSON).content(validRequest()))
                .andExpect(status().isConflict());

        verify(db, never()).update(startsWith("UPDATE equipment_listings"), any(Object[].class));
    }

    @Test
    void resubmissionRequiresAuthentication() throws Exception {
        mvc.perform(put("/api/equipment/{id}/resubmit", EQUIPMENT)
                        .contentType(APPLICATION_JSON).content(validRequest()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void invalidListingFieldsAreRejected() throws Exception {
        mvc.perform(put("/api/equipment/{id}/resubmit", EQUIPMENT)
                        .with(SecurityMockMvcRequestPostProcessors.user("farmer@example.test").roles("FARMER"))
                        .contentType(APPLICATION_JSON)
                        .content("{\"categoryId\":null,\"title\":\" \",\"condition\":\"BROKEN\",\"rateAmount\":0}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(db);
    }

    private static String validRequest() {
        return "{\"categoryId\":\"" + CATEGORY + "\",\"title\":\"Corrected tractor\",\"description\":\"Updated details\",\"brand\":\"FarmCo\",\"model\":\"X1\",\"year\":2022,\"condition\":\"GOOD\",\"rateAmount\":750.00,\"operatorAvailable\":false,\"deliveryAvailable\":true,\"specifications\":{\"powerHp\":45}}";
    }

    private static String validRequestWithProtectedFields() {
        String request = validRequest();
        return request.substring(0, request.length() - 1) + ",\"status\":\"ACTIVE\",\"ownerUserId\":\"" + UUID.randomUUID() + "\",\"moderationNote\":\"injected\",\"reviewedBy\":\"" + UUID.randomUUID() + "\"}";
    }

    private static Map<String, Object> responseMap() {
        return Map.ofEntries(
                Map.entry("id", EQUIPMENT), Map.entry("title", "Corrected tractor"), Map.entry("description", "Updated details"),
                Map.entry("category", "Tractors"), Map.entry("rateAmount", BigDecimal.valueOf(750)), Map.entry("rateUnit", "DAY"),
                Map.entry("currency", "INR"), Map.entry("condition", "GOOD"), Map.entry("status", "PENDING_REVIEW"),
                Map.entry("brand", "FarmCo"), Map.entry("model", "X1"), Map.entry("year", 2022), Map.entry("location", "Sehore"),
                Map.entry("createdAt", Timestamp.from(Instant.parse("2025-01-01T00:00:00Z"))),
                Map.entry("updatedAt", Timestamp.from(Instant.parse("2025-02-01T00:00:00Z"))));
    }
}
