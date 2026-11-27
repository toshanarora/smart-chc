package com.smartchc.backend.identity;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

/** Resolves current account status and roles on each bearer request so suspension takes effect immediately. */
@Component
public class CurrentUserJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {
    private final IdentityService identities;
    public CurrentUserJwtAuthenticationConverter(IdentityService identities) { this.identities=identities; }
    @Override public AbstractAuthenticationToken convert(Jwt jwt) {
        UserDetails current=identities.loadUserByUsername(jwt.getSubject());
        if(!current.isEnabled()) throw new DisabledException("Account is not active");
        return new UsernamePasswordAuthenticationToken(current,jwt,current.getAuthorities());
    }
}
