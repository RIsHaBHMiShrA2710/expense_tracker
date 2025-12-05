package com.rishabh.expense_tracker.model;

import lombok.Data;

@Data
public class SyncProgress {
    private int total;
    private int processed;
    private int newTransactions;
    private boolean running;
}