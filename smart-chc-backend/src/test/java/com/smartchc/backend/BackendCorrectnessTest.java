package com.smartchc.backend;

import com.smartchc.backend.administration.GovernanceController;
import com.smartchc.backend.availability.AvailabilityController;
import com.smartchc.backend.catalog.MarketplaceController;
import com.smartchc.backend.common.ApiExceptionHandler;
import com.smartchc.backend.identity.CurrentUserJwtAuthenticationConverter;
import com.smartchc.backend.identity.IdentityService;
import com.smartchc.backend.rental.RentalController;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.DisabledException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class BackendCorrectnessTest {
    private final JdbcTemplate db=mock(JdbcTemplate.class);
    private final UUID viewer=UUID.randomUUID(), owner=UUID.randomUUID(), renter=UUID.randomUUID(), equipment=UUID.randomUUID(), rental=UUID.randomUUID();

    @Test void completedRentalReviewsRemainPrivateToParticipants() {
        stubUserId("outsider@example.test",viewer);
        doReturn(row("owner_user_id",owner,"renter_user_id",renter,"status","COMPLETED"))
                .when(db).queryForMap(eq("SELECT * FROM rentals WHERE id=?"),any(Object[].class));
        var controller=new GovernanceController(db);
        assertThrows(ResponseStatusException.class,()->controller.reviews(rental,auth("outsider@example.test")));
        verify(db,never()).queryForList(anyString(),any(Object[].class));
    }

    @Test void suspendedAccountCannotConvertPreviouslyIssuedJwt() {
        IdentityService identities=mock(IdentityService.class);
        when(identities.loadUserByUsername("suspended@example.test"))
                .thenReturn(User.withUsername("suspended@example.test").password("x").authorities("ROLE_FARMER").disabled(true).build());
        var converter=new CurrentUserJwtAuthenticationConverter(identities);
        Jwt token=Jwt.withTokenValue("previous-token").header("alg","HS256").subject("suspended@example.test").issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(60)).build();
        assertThrows(DisabledException.class,()->converter.convert(token));
    }

    @Test void bearerAuthoritiesComeFromCurrentDatabaseRoles() {
        IdentityService identities=mock(IdentityService.class);
        when(identities.loadUserByUsername("farmer@example.test"))
                .thenReturn(User.withUsername("farmer@example.test").password("x").authorities("ROLE_FARMER").build());
        Jwt token=Jwt.withTokenValue("old-admin-token").header("alg","HS256").subject("farmer@example.test").claim("roles",List.of("ADMIN")).issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(60)).build();
        var auth=new CurrentUserJwtAuthenticationConverter(identities).convert(token);
        assertEquals("ROLE_FARMER",auth.getAuthorities().iterator().next().getAuthority());
    }

    @Test void databaseConflictsBecomeSafeHttpConflicts() {
        var response=new ApiExceptionHandler().dataConflict(new DataIntegrityViolationException("internal constraint text"));
        assertEquals(409,response.getStatusCode().value());
        assertFalse(response.getBody().message().contains("internal constraint"));
    }

    @Test void equipmentCannotUseAnotherFarmersAddress() {
        stubUserId("owner@example.test",owner);
        when(db.queryForObject(contains("equipment_categories"),eq(Boolean.class),any(Object[].class))).thenReturn(true);
        when(db.queryForObject(contains("farmer_addresses"),eq(Boolean.class),any(Object[].class))).thenReturn(false);
        var body=new MarketplaceController.ListingRequest(UUID.randomUUID(),UUID.randomUUID(),"Tractor",null,"Brand","Model",2022,"GOOD",BigDecimal.valueOf(500),false,false,Map.of());
        assertThrows(ResponseStatusException.class,()->new MarketplaceController(db).create(body,auth("owner@example.test")));
        verify(db,never()).update(startsWith("INSERT INTO equipment_listings"),any(Object[].class));
    }

    @Test void materialEditOfActiveListingReturnsItToModeration() {
        UUID category=UUID.randomUUID();
        Map<String,Object> current=row("status","ACTIVE","category_id",category,"address_id",null,"title","Old title","description","Description","brand","Brand","model","Model","year",2022,"condition","GOOD","specifications","{\"power\":45}");
        doReturn(current).when(db).queryForMap(contains("FOR UPDATE"),any(Object[].class));
        when(db.queryForObject(contains("equipment_categories"),eq(Boolean.class),any(Object[].class))).thenReturn(true);
        when(db.update(contains("UPDATE equipment_listings SET"),any(Object[].class))).thenReturn(1);
        doReturn(Map.of("id",UUID.randomUUID())).when(db).queryForMap(eq("SELECT * FROM equipment_listings WHERE id=?"),any(Object[].class));
        var body=new MarketplaceController.ListingRequest(category,null,"New title","Description","Brand","Model",2022,"GOOD",BigDecimal.valueOf(500),false,false,Map.of("power",45));
        new MarketplaceController(db).update(equipment,body,auth("owner@example.test"));
        ArgumentCaptor<Object[]> args=ArgumentCaptor.forClass(Object[].class);
        verify(db).update(contains("UPDATE equipment_listings SET"),args.capture());
        assertTrue(Arrays.asList(args.getValue()).contains("PENDING_REVIEW"));
    }

    @Test void myListingsExposeCorrectionFieldsAndRejectionReasonOnlyInOwnerScopedQuery() {
        stubUserId("owner@example.test",owner);
        when(db.queryForList(anyString(),any(Object[].class))).thenReturn(List.of(row("id",equipment,"status","REJECTED","moderationNote","Repair guards")));

        List<Map<String,Object>> result=new MarketplaceController(db).myListings(auth("owner@example.test"));

        assertEquals("Repair guards",result.get(0).get("moderationNote"));
        ArgumentCaptor<String> sql=ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<Object[]> args=ArgumentCaptor.forClass(Object[].class);
        verify(db).queryForList(sql.capture(),args.capture());
        assertTrue(sql.getValue().contains("e.moderation_note AS \"moderationNote\""));
        assertTrue(sql.getValue().contains("e.category_id AS \"categoryId\""));
        assertTrue(sql.getValue().contains("e.address_id AS \"addressId\""));
        assertTrue(sql.getValue().contains("e.specifications::text AS \"specifications\""));
        assertTrue(sql.getValue().contains("WHERE e.owner_user_id=?"));
        assertArrayEquals(new Object[]{owner},args.getValue());
    }

    @Test void pendingModerationQueueUsesBoundedNewestFirstPagination() {
        when(db.queryForObject("SELECT count(*) FROM equipment_listings WHERE status='PENDING_REVIEW'",Long.class)).thenReturn(5L);
        List<Map<String,Object>> rows=List.of(row("id",equipment,"status","PENDING_REVIEW"));
        when(db.queryForList(anyString(),any(Object[].class))).thenReturn(rows);

        var result=new MarketplaceController(db).pendingEquipment(1,2);

        assertEquals(rows,result.items());
        assertEquals(1,result.currentPage());
        assertEquals(2,result.pageSize());
        assertEquals(5,result.totalItems());
        assertEquals(3,result.totalPages());
        ArgumentCaptor<String> sql=ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<Object[]> args=ArgumentCaptor.forClass(Object[].class);
        verify(db).queryForList(sql.capture(),args.capture());
        assertTrue(sql.getValue().contains("WHERE e.status='PENDING_REVIEW'"));
        assertTrue(sql.getValue().contains("ORDER BY e.created_at DESC,e.id DESC"));
        assertTrue(sql.getValue().endsWith("LIMIT ? OFFSET ?"));
        assertArrayEquals(new Object[]{2,2L},args.getValue());
    }

    @Test void pendingModerationQueueRejectsInvalidPaginationBeforeQuerying() {
        var controller=new MarketplaceController(db);
        assertEquals(400,assertThrows(ResponseStatusException.class,()->controller.pendingEquipment(-1,20)).getStatusCode().value());
        assertEquals(400,assertThrows(ResponseStatusException.class,()->controller.pendingEquipment(0,0)).getStatusCode().value());
        assertEquals(400,assertThrows(ResponseStatusException.class,()->controller.pendingEquipment(0,51)).getStatusCode().value());
        verifyNoInteractions(db);
    }

    @Test void unavailableAndMissingListingsAreNotReportedAsAvailable() {
        when(db.queryForObject(contains("equipment_listings"),eq(Boolean.class),any(Object[].class))).thenReturn(false);
        assertThrows(ResponseStatusException.class,()->new AvailabilityController(db).availability(equipment,LocalDate.now(),LocalDate.now()));
        verify(db,never()).queryForObject(contains("equipment_blocked_periods"),eq(Integer.class),any(Object[].class));
    }

    @Test void completedRentalCannotHaveAnExtensionApproved() {
        stubUserId("owner@example.test",owner);
        doReturn(row("equipment_id",equipment,"owner_user_id",owner,"renter_user_id",renter,"status","COMPLETED"))
                .when(db).queryForMap(eq("SELECT * FROM rentals WHERE id=? FOR UPDATE"),any(Object[].class));
        when(db.queryForObject(contains("equipment_listings"),eq(UUID.class),any(Object[].class))).thenReturn(equipment);
        var body=new RentalController.DecisionBody(true,"Approved");
        assertThrows(ResponseStatusException.class,()->new RentalController(db).decideExtension(rental,UUID.randomUUID(),body,auth("owner@example.test")));
        verify(db,never()).update(anyString(),any(Object[].class));
    }

    @Test void complaintCannotNameAnUnrelatedUser() {
        stubUserId("renter@example.test",renter);
        doReturn(row("owner_user_id",owner,"renter_user_id",renter)).when(db).queryForMap(eq("SELECT owner_user_id,renter_user_id FROM rentals WHERE id=?"),any(Object[].class));
        var body=new GovernanceController.ComplaintBody(rental,UUID.randomUUID(),"DAMAGE","Complaint details");
        assertThrows(ResponseStatusException.class,()->new GovernanceController(db).complaint(body,auth("renter@example.test")));
        verify(db,never()).update(startsWith("INSERT INTO complaints"),any(Object[].class));
    }

    @Test void availabilityOverlapSqlTypesNullableAndNonNullableRentalIds() {
        LocalDate day=LocalDate.now().plusDays(4);
        stubUserId("renter@example.test",renter);
        doReturn(row("owner_user_id",owner,"rate_amount",BigDecimal.valueOf(100),"status","ACTIVE"))
                .when(db).queryForMap(contains("owner_user_id,rate_amount,status"),any(Object[].class));
        when(db.queryForObject(contains("equipment_blocked_periods"),eq(Integer.class),any(Object[].class))).thenReturn(0);
        when(db.queryForObject(contains("FROM rentals WHERE equipment_id=?"),eq(Integer.class),any(Object[].class))).thenReturn(1);
        RentalController controller=new RentalController(db);
        assertThrows(ResponseStatusException.class,()->controller.request(new RentalController.RentalRequestBody(equipment,day,day,null),auth("renter@example.test")));
        ArgumentCaptor<Object[]> nullArgs=ArgumentCaptor.forClass(Object[].class);
        verify(db).queryForObject(contains("CAST(? AS uuid) IS NULL"),eq(Integer.class),nullArgs.capture());
        assertNull(nullArgs.getValue()[3]);

        doReturn(row("equipment_id",equipment,"renter_user_id",renter,"owner_user_id",owner,"status","ACTIVE","planned_end_date",java.sql.Date.valueOf(day)))
                .when(db).queryForMap(eq("SELECT * FROM rentals WHERE id=?"),any(Object[].class));
        when(db.queryForObject(contains("FROM rentals WHERE equipment_id=?"),eq(Integer.class),any(Object[].class))).thenReturn(1);
        assertThrows(ResponseStatusException.class,()->controller.extension(rental,new RentalController.ExtensionBody(day.plusDays(2)),auth("renter@example.test")));
        ArgumentCaptor<Object[]> nonNullArgs=ArgumentCaptor.forClass(Object[].class);
        verify(db,times(2)).queryForObject(contains("CAST(? AS uuid) IS NULL"),eq(Integer.class),nonNullArgs.capture());
        assertNotNull(nonNullArgs.getAllValues().get(1)[3]);
    }

    private void stubUserId(String email,UUID id) {
        when(db.queryForObject(eq("SELECT id FROM users WHERE email=?"),eq(UUID.class),any(Object[].class))).thenReturn(id);
    }
    private static org.springframework.security.core.Authentication auth(String email) {
        var a=mock(org.springframework.security.core.Authentication.class); when(a.getName()).thenReturn(email); return a;
    }
    private static Map<String,Object> row(Object... pairs) {
        Map<String,Object> map=new HashMap<>(); for(int i=0;i<pairs.length;i+=2) map.put((String)pairs[i],pairs[i+1]); return map;
    }
}
