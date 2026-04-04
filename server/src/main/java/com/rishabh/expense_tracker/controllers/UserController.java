package com.rishabh.expense_tracker.controllers;

import com.rishabh.expense_tracker.model.User;
import com.rishabh.expense_tracker.services.JwtService;
import com.rishabh.expense_tracker.services.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("api/auth")
public class UserController {
    @Autowired
    private UserService userService;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private AuthenticationManager authenticationManager;
    @Autowired
    private JwtService jwtService;

    @PostMapping("/login")
    public String login(@RequestBody User user) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(user.getEmail(), user.getPassword()));

        if (authentication.isAuthenticated()) {
            return jwtService.generateToken(user.getEmail());

        } else {
            return "Failure";
        }
    }

    @PostMapping("/register")
    public String register(@RequestBody User user) {
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        userService.saveUser(user);
        return "User Saved Successfuly";
    }

    @GetMapping(value = "/hello")
    public String hello() {
        return "Hello World";
    }

    @GetMapping("/mobile/google")
    public void mobileGoogleLogin(jakarta.servlet.http.HttpServletRequest request,
            jakarta.servlet.http.HttpServletResponse response, @RequestParam String redirectUri)
            throws java.io.IOException {
        request.getSession().setAttribute("mobileRedirectUri", redirectUri);
        response.sendRedirect("/oauth2/authorize/google");
    }
}
