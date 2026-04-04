package com.rishabh.expense_tracker.security;

import com.rishabh.expense_tracker.model.AuthProvider;
import com.rishabh.expense_tracker.model.User;
import com.rishabh.expense_tracker.repo.UserRepo;
import com.rishabh.expense_tracker.services.JwtService;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.Optional;

@Slf4j
@Component
@RequiredArgsConstructor
public class OAuth2SuccessHandler implements AuthenticationSuccessHandler {

    private final UserRepo userRepository;
    private final JwtService jwtService;
    // 1. Inject this service to access the Tokens (Access/Refresh)
    private final OAuth2AuthorizedClientService authorizedClientService;

    @Value("${app.oauth2.redirect-url:http://localhost:5173/oauth-success}")
    private String frontendRedirectUrl;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication) throws IOException, ServletException {

        try {
            OAuth2AuthenticationToken oauthToken = (OAuth2AuthenticationToken) authentication;
            OAuth2User oauthUser = oauthToken.getPrincipal();

            // 2. Fetch the Authorized Client to get tokens
            OAuth2AuthorizedClient client = authorizedClientService.loadAuthorizedClient(
                    oauthToken.getAuthorizedClientRegistrationId(),
                    oauthToken.getName());

            String accessToken = client.getAccessToken().getTokenValue();
            String refreshToken = null;
            if (client.getRefreshToken() != null) {
                refreshToken = client.getRefreshToken().getTokenValue();
            }

            String email = oauthUser.getAttribute("email");
            String name = oauthUser.getAttribute("name");
            // Use "sub" for Google as the unique ID
            String providerId = oauthUser.getAttribute("sub");

            log.info("Google OAuth success for email: {}", email);

            if (email == null || email.isEmpty()) {
                response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Email not provided by Google");
                return;
            }

            // 3. Pass tokens to the save method
            User user = findOrCreateUser(email, name, providerId, accessToken, refreshToken);

            // Generate JWT token for your app
            String jwt = jwtService.generateToken(user.getEmail());

            String mobileRedirectUri = (String) request.getSession().getAttribute("mobileRedirectUri");
            String targetBaseUrl;
            if (mobileRedirectUri != null) {
                targetBaseUrl = mobileRedirectUri;
                request.getSession().removeAttribute("mobileRedirectUri"); // clear it
            } else {
                targetBaseUrl = frontendRedirectUrl;
            }

            // Redirect appropriately
            String redirectUrl = targetBaseUrl + "?token=" + jwt + "&user=" +
                    java.net.URLEncoder.encode("{\"email\":\"" + email + "\",\"name\":\"" + name + "\"}", "UTF-8");

            response.sendRedirect(redirectUrl);

        } catch (Exception e) {
            log.error("Error during OAuth2 authentication", e);
            response.sendError(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Authentication failed");
        }
    }

    private User findOrCreateUser(String email, String name, String providerId, String accessToken,
            String refreshToken) {
        Optional<User> existingUser = userRepository.findByEmail(email);

        User user;
        if (existingUser.isPresent()) {
            user = existingUser.get();
            // Update existing user tokens
            user.setGoogleAccessToken(accessToken);
            if (refreshToken != null) {
                user.setGoogleRefreshToken(refreshToken);
            }
            // Update provider info
            if (user.getProvider() != AuthProvider.GOOGLE) {
                user.setProvider(AuthProvider.GOOGLE);
            }
            user.setProviderId(providerId);
            user.setEmailVerified(true);
        } else {
            // Create new user
            user = new User();
            user.setEmail(email);
            user.setName(name != null ? name : email.split("@")[0]);
            user.setProvider(AuthProvider.GOOGLE);
            user.setProviderId(providerId);
            user.setEmailVerified(true);
            user.setGoogleAccessToken(accessToken);
            user.setGoogleRefreshToken(refreshToken);
        }

        return userRepository.save(user);
    }
}