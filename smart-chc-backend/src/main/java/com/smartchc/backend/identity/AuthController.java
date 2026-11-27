package com.smartchc.backend.identity;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/auth")
public class AuthController {
    private final IdentityService identities; private final AuthenticationManager auth; private final JwtTokenService tokens;
    public AuthController(IdentityService identities,AuthenticationManager auth,JwtTokenService tokens) { this.identities=identities; this.auth=auth; this.tokens=tokens; }
    @PostMapping("/register") @ResponseStatus(HttpStatus.CREATED)
    public IdentityService.Profile register(@Valid @RequestBody IdentityService.RegisterRequest request) { return identities.register(request); }
    @PostMapping("/login")
    public TokenResponse login(@Valid @RequestBody IdentityService.LoginRequest request) {
        Authentication result=auth.authenticate(new UsernamePasswordAuthenticationToken(request.email(),request.password()));
        String email=((UserDetails)result.getPrincipal()).getUsername();
        return new TokenResponse(tokens.issue(email,identities.roleCodes(email)),"Bearer",tokens.expiresInSeconds(),identities.byEmail(email));
    }
    @GetMapping("/me") public IdentityService.Profile me(Authentication auth) { return identities.byEmail(auth.getName()); }
    @PatchMapping("/me") public IdentityService.Profile update(Authentication auth,@Valid @RequestBody IdentityService.ProfileUpdate request) { return identities.updateProfile(auth.getName(),request.displayName(),request.about(),request.preferredLanguage()); }
    public record TokenResponse(String accessToken,String tokenType,long expiresInSeconds,IdentityService.Profile user) {}
}
