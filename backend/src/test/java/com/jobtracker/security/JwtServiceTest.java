package com.jobtracker.security;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private static final String SECRET =
            "test-secret-key-that-is-long-enough-for-hmac-sha-256-algorithm-1234567890";

    @Test
    void generatedTokenContainsSubject() {
        JwtService jwtService = new JwtService(SECRET, 3_600_000L);

        String token = jwtService.generateToken("alice@example.com");

        assertThat(token).isNotBlank();
        assertThat(jwtService.extractUsername(token)).isEqualTo("alice@example.com");
    }

    @Test
    void validTokenIsAcceptedForMatchingUser() {
        JwtService jwtService = new JwtService(SECRET, 3_600_000L);
        String token = jwtService.generateToken("bob@example.com");

        assertThat(jwtService.isTokenValid(token, "bob@example.com")).isTrue();
    }

    @Test
    void tokenIsRejectedForDifferentUser() {
        JwtService jwtService = new JwtService(SECRET, 3_600_000L);
        String token = jwtService.generateToken("bob@example.com");

        assertThat(jwtService.isTokenValid(token, "eve@example.com")).isFalse();
    }

    @Test
    void expiredTokenIsInvalid() {
        JwtService jwtService = new JwtService(SECRET, -1_000L);
        String token = jwtService.generateToken("carol@example.com");

        assertThat(jwtService.isTokenValid(token, "carol@example.com")).isFalse();
    }

    @Test
    void malformedTokenIsInvalid() {
        JwtService jwtService = new JwtService(SECRET, 3_600_000L);

        assertThat(jwtService.isTokenValid("not-a-real-token", "carol@example.com")).isFalse();
    }
}
