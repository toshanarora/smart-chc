package com.smartchc.backend.identity;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class IdentityService implements UserDetailsService {
    private final JdbcTemplate db; private final PasswordEncoder passwords;
    public IdentityService(JdbcTemplate db, PasswordEncoder passwords) { this.db=db; this.passwords=passwords; }

    @Transactional
    public Profile register(RegisterRequest r) {
        UUID id=UUID.randomUUID();
        db.update("INSERT INTO users(id,email,phone,password_hash) VALUES (?,?,?,?)",id,r.email().trim().toLowerCase(),blank(r.phone()),passwords.encode(r.password()));
        db.update("INSERT INTO farmer_profiles(user_id,display_name) VALUES (?,?)",id,r.displayName().trim());
        db.update("INSERT INTO user_roles(user_id,role_id) SELECT ?,id FROM roles WHERE code='FARMER'",id);
        return profile(id);
    }
    public Profile profile(UUID id) {
        Map<String,Object> user=db.queryForMap("SELECT u.id,u.email,u.phone,p.display_name FROM users u JOIN farmer_profiles p ON p.user_id=u.id WHERE u.id=?",id);
        String email=(String)user.get("email");
        return new Profile((UUID)user.get("id"),email,(String)user.get("phone"),(String)user.get("display_name"),roleCodes(email));
    }
    public Profile byEmail(String email) {
        UUID id=db.queryForObject("SELECT id FROM users WHERE email=?",UUID.class,email.trim().toLowerCase()); return profile(id);
    }
    public java.util.List<String> roleCodes(String email) { return db.queryForList("SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id JOIN users u ON u.id=ur.user_id WHERE u.email=? ORDER BY r.code",String.class,email.trim().toLowerCase()); }
    @Transactional public Profile updateProfile(String email,String displayName,String about,String preferredLanguage) {
        UUID id=db.queryForObject("SELECT id FROM users WHERE email=?",UUID.class,email.trim().toLowerCase());
        db.update("UPDATE farmer_profiles SET display_name=?,about=?,preferred_language=? WHERE user_id=?",displayName.trim(),about,preferredLanguage,id);
        return profile(id);
    }
    @Override public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        try {
            return db.queryForObject("SELECT u.email,u.password_hash,u.status,array_agg(r.code) roles FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles r ON r.id=ur.role_id WHERE u.email=? GROUP BY u.id",(rs,n)-> {
                String[] roles=(String[])rs.getArray("roles").getArray();
                return User.withUsername(rs.getString("email")).password(rs.getString("password_hash")).authorities(java.util.Arrays.stream(roles).map(x->"ROLE_"+x).toArray(String[]::new)).disabled(!"ACTIVE".equals(rs.getString("status"))).build();
            },email.trim().toLowerCase());
        } catch (org.springframework.dao.EmptyResultDataAccessException e) { throw new UsernameNotFoundException("Account not found"); }
    }
    private static String blank(String s) { return s==null||s.isBlank()?null:s.trim(); }
    public record RegisterRequest(@jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max=120) String displayName,
       @jakarta.validation.constraints.Email @jakarta.validation.constraints.NotBlank String email,
       @jakarta.validation.constraints.Size(max=20) String phone,
       @jakarta.validation.constraints.Size(min=10,max=72) String password) {}
    public record Profile(UUID id,String email,String phone,String displayName,List<String> roles) {}
    public record ProfileUpdate(@jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max=120) String displayName,@jakarta.validation.constraints.Size(max=2000) String about,@jakarta.validation.constraints.Size(max=12) String preferredLanguage) {}
    public record LoginRequest(@jakarta.validation.constraints.Email @jakarta.validation.constraints.NotBlank String email,@jakarta.validation.constraints.NotBlank String password) {}
}
