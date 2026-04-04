package com.rishabh.expense_tracker.controllers;

import com.rishabh.expense_tracker.model.Transaction;
import com.rishabh.expense_tracker.model.User;
import com.rishabh.expense_tracker.repo.TransactionRepo;
import com.rishabh.expense_tracker.repo.UserRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
public class TransactionController {

        private final TransactionRepo transactionRepo;
        private final UserRepo userRepo;

        @GetMapping
        public ResponseEntity<List<Transaction>> getUserTransactions(Principal principal) {
                User user = userRepo.findByEmail(principal.getName())
                                .orElseThrow(() -> new RuntimeException("User not found"));

                List<Transaction> transactions = transactionRepo.findAllByUserOrderByTransactionDateDesc(user);
                return ResponseEntity.ok(transactions);
        }
}