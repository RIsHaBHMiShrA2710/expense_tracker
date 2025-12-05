package com.rishabh.expense_tracker.repo;

import com.rishabh.expense_tracker.model.RawEmail;
import com.rishabh.expense_tracker.model.User; // <--- THIS IMPORT IS CRITICAL
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface RawEmailRepo extends JpaRepository<RawEmail, Long> {
    Optional<RawEmail> findByMessageIdAndUser(String messageId, User user);
}