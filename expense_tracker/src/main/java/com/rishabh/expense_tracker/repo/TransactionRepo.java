package com.rishabh.expense_tracker.repo;

import com.rishabh.expense_tracker.model.Transaction;
import com.rishabh.expense_tracker.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TransactionRepo extends JpaRepository<Transaction, Long> {
    List<Transaction> findAllByUserOrderByTransactionDateDesc(User user);
}