package com.vinaykpro.uno.service;

import com.vinaykpro.uno.dto.AuthResponse;
import com.vinaykpro.uno.entity.RefreshToken;
import com.vinaykpro.uno.entity.User;
import com.vinaykpro.uno.repository.UserRepository;
import com.vinaykpro.uno.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.NoSuchElementException;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService, RefreshTokenService refreshTokenService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
    }

    public User register(String username, String password) {

        if (userRepository.existsByUsername(username)) {
            throw new IllegalStateException("Username already exists");
        }

        String passwordHash = passwordEncoder.encode(password);

        User user = new User(username, passwordHash);

        return userRepository.save(user);
    }

    public AuthResponse login(String username, String password) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new SecurityException("Username not found"));

        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new SecurityException("Invalid username or password");
        }

        String accessToken = jwtService.generateToken(
                user.getId(),
                user.getUsername()
        );

        String refreshToken = refreshTokenService.createRefreshToken(user);

        return new AuthResponse(accessToken, refreshToken);
    }

    public AuthResponse refresh(String rawRefreshToken) {

        RefreshToken oldToken = refreshTokenService.validate(rawRefreshToken);

        User user = oldToken.getUser();

        // Rotate the refresh token
        refreshTokenService.revoke(oldToken);

        String newAccessToken = jwtService.generateToken(
                user.getId(),
                user.getUsername()
        );

        String newRefreshToken = refreshTokenService.createRefreshToken(user);

        return new AuthResponse(
                newAccessToken,
                newRefreshToken
        );
    }

    public void logout(String refreshToken) {
        try {
            RefreshToken token = refreshTokenService.validate(refreshToken);
            refreshTokenService.revoke(token);
        } catch(IllegalArgumentException ignored) {}
    }

    public User getUserById(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new NoSuchElementException("User not found"));
    }
}