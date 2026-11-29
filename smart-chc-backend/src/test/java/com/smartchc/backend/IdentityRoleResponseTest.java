package com.smartchc.backend;

import com.smartchc.backend.identity.AuthController;
import com.smartchc.backend.identity.IdentityService;
import com.smartchc.backend.identity.JwtTokenService;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import org.mockito.ArgumentCaptor;
import static org.mockito.Mockito.*;

class IdentityRoleResponseTest {
    private static final String ROLE_CODES_SQL="SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id JOIN users u ON u.id=ur.user_id WHERE u.email=? ORDER BY r.code";
    private final JdbcTemplate db=mock(JdbcTemplate.class);

    @Test void registeredUsersReceiveFarmerAndCannotSupplyRoles() {
        PasswordEncoder passwords=mock(PasswordEncoder.class);
        when(passwords.encode(anyString())).thenReturn("encoded-test-value");
        when(db.queryForMap(anyString(),any(Object[].class))).thenReturn(userRow(UUID.randomUUID(),"farmer@example.test"));
        when(db.queryForList(eq(ROLE_CODES_SQL),eq(String.class),any(Object[].class))).thenReturn(List.of("FARMER"));

        var profile=new IdentityService(db,passwords).register(new IdentityService.RegisterRequest(
                "Farmer","farmer@example.test",null,"test-password-value"));

        assertEquals(List.of("FARMER"),profile.roles());
        assertFalse(List.of(IdentityService.RegisterRequest.class.getRecordComponents()).stream()
                .anyMatch(component->component.getName().equals("roles")));
        assertFalse(List.of(IdentityService.LoginRequest.class.getRecordComponents()).stream()
                .anyMatch(component->component.getName().equals("roles")));
        verify(db).update(contains("INSERT INTO user_roles(user_id,role_id) SELECT ?,id FROM roles WHERE code='FARMER'"),any(Object[].class));
    }

    @Test void adminProfileUsesCurrentDatabaseRoleAssignments() {
        UUID userId=UUID.randomUUID();
        when(db.queryForObject(eq("SELECT id FROM users WHERE email=?"),eq(UUID.class),any(Object[].class))).thenReturn(userId);
        when(db.queryForMap(anyString(),any(Object[].class))).thenReturn(userRow(userId,"admin@example.test"));
        when(db.queryForList(eq(ROLE_CODES_SQL),eq(String.class),any(Object[].class))).thenReturn(List.of("ADMIN"));

        var profile=new IdentityService(db,mock(PasswordEncoder.class)).byEmail("admin@example.test");

        assertEquals(List.of("ADMIN"),profile.roles());
        ArgumentCaptor<Object[]> arguments=ArgumentCaptor.forClass(Object[].class);
        verify(db).queryForList(eq(ROLE_CODES_SQL),eq(String.class),arguments.capture());
        assertArrayEquals(new Object[]{"admin@example.test"},arguments.getValue());
    }

    @Test void loginAndMeReturnTheSameRoleBearingUserProfile() {
        IdentityService identities=mock(IdentityService.class);
        AuthenticationManager authenticationManager=mock(AuthenticationManager.class);
        JwtTokenService tokens=mock(JwtTokenService.class);
        String email="admin@example.test";
        var profile=new IdentityService.Profile(UUID.randomUUID(),email,null,"Admin",List.of("ADMIN"));
        var principal=User.withUsername(email).password("unused-test-value").authorities("ROLE_ADMIN").build();
        when(authenticationManager.authenticate(any(Authentication.class))).thenReturn(
                new UsernamePasswordAuthenticationToken(principal,null,List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
        when(identities.roleCodes(email)).thenReturn(List.of("ADMIN"));
        when(identities.byEmail(email)).thenReturn(profile);
        when(tokens.issue(email,List.of("ADMIN"))).thenReturn("test-token-not-printed");
        when(tokens.expiresInSeconds()).thenReturn(3600L);
        var controller=new AuthController(identities,authenticationManager,tokens);

        var login=controller.login(new IdentityService.LoginRequest(email,"test-password-value"));
        var current=controller.me(auth(email));

        assertEquals(profile,login.user());
        assertEquals(login.user(),current);
        assertEquals(List.of("ADMIN"),login.user().roles());
    }

    private static Map<String,Object> userRow(UUID id,String email) {
        Map<String,Object> row=new HashMap<>();
        row.put("id",id);
        row.put("email",email);
        row.put("phone",null);
        row.put("display_name",email);
        return row;
    }

    private static Authentication auth(String email) {
        Authentication authentication=mock(Authentication.class);
        when(authentication.getName()).thenReturn(email);
        return authentication;
    }
}
