package com.rishabh.expense_tracker.repo;

import com.rishabh.expense_tracker.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface UserRepo extends JpaRepository<User, Integer> {
    Optional<User> findByEmail(String email);

    // Fix for MyUserDetailsService error:
    Optional<User> findByProviderId(String providerId);
}