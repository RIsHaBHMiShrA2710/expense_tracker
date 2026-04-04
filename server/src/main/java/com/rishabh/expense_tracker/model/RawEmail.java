package com.rishabh.expense_tracker.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "raw_emails")
public class RawEmail {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String messageId;
    private boolean parsed;
    private LocalDateTime emailDate;

    @Column(columnDefinition = "TEXT")
    private String snippet;
    private String subject;
    private String fromEmail;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;
}