package com.smartchc.backend;

import com.smartchc.backend.identity.JwtTokenService;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.junit.jupiter.api.Test;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class JwtTokenServiceTest {
    private static final byte[] KEY="test-key-with-at-least-32-bytes-long".getBytes(StandardCharsets.UTF_8);
    private JwtTokenService service() { return new JwtTokenService(new NimbusJwtEncoder(new ImmutableSecret<>(KEY)),60); }
    private JwtDecoder decoder() { return NimbusJwtDecoder.withSecretKey(new SecretKeySpec(KEY,"HmacSHA256")).macAlgorithm(MacAlgorithm.HS256).build(); }
    @Test void issuesAndValidatesToken() { var token=service().issue("farmer@example.test",List.of("FARMER")); Jwt decoded=decoder().decode(token); assertEquals("farmer@example.test",decoded.getSubject()); assertEquals(List.of("FARMER"),decoded.getClaimAsStringList("roles")); }
    @Test void rejectsTamperedToken() { var token=service().issue("farmer@example.test",List.of("FARMER")); assertThrows(JwtException.class,()->decoder().decode(token.substring(0,token.length()-2)+"xx")); }
}
