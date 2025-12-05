package com.rishabh.expense_tracker.services;

import com.rishabh.expense_tracker.model.User;
import com.rishabh.expense_tracker.repo.UserRepo;
import com.rishabh.expense_tracker.security.UserPrincipal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class MyUserDetailsService implements UserDetailsService {

    @Autowired
    private UserRepo repo;

    public UserDetails loadUserByEmail(String email) throws UsernameNotFoundException{
        Optional<User> user = repo.findByEmail(email);

        if (user.isEmpty()) {
            throw new UsernameNotFoundException("No user with email " + email + " found");
        }

        return new UserPrincipal(user.get());
    }

    public UserDetails loadUserByProviderId(String providerId) throws UsernameNotFoundException{
        Optional<User> user = repo.findByProviderId(providerId);

        if(user.isEmpty()) {
            throw new UsernameNotFoundException("No user with the google account exists");
        }
        return new UserPrincipal(user.get());
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        return loadUserByEmail(username);
    }
}
