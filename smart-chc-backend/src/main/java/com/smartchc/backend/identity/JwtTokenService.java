package com.smartchc.backend.identity;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Component;
import java.time.Instant;
import java.util.List;

@Component
public class JwtTokenService {
    private final JwtEncoder encoder;
    private final long minutes;
    public JwtTokenService(JwtEncoder encoder,@Value("${app.jwt.expiration-minutes}") long minutes) { this.encoder=encoder; this.minutes=minutes; }
    public String issue(String subject,List<String> roles) {
        Instant now=Instant.now();
        JwtClaimsSet claims=JwtClaimsSet.builder().subject(subject).issuedAt(now).expiresAt(now.plusSeconds(minutes*60)).claim("roles",roles).build();
        JwsHeader header=JwsHeader.with(MacAlgorithm.HS256).type("JWT").build();
        return encoder.encode(JwtEncoderParameters.from(header,claims)).getTokenValue();
    }
    public long expiresInSeconds() { return minutes*60; }
}
