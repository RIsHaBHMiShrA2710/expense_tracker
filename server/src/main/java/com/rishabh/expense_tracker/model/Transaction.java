package com.rishabh.expense_tracker.model;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "transactions")
public class Transaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private BigDecimal amount;
    private String merchant;
    private LocalDateTime transactionDate;
    private String source; // e.g., "hdfc_email"
    private String rawSourceId; // email messageId
    private String category; // PERSONAL or MERCHANT

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;
}