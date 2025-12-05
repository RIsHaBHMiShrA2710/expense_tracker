package com.rishabh.expense_tracker.services;

import com.rishabh.expense_tracker.model.RawEmail;
import com.rishabh.expense_tracker.model.Transaction;
import com.rishabh.expense_tracker.model.User;
import com.rishabh.expense_tracker.model.SyncProgress;
import com.rishabh.expense_tracker.repo.RawEmailRepo;
import com.rishabh.expense_tracker.repo.TransactionRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
public class SyncService {

    private final GmailService gmailService;
    private final RawEmailRepo rawEmailRepo;
    private final TransactionRepo transactionRepo;

    private static final Map<Long, SyncProgress> PROGRESS = new ConcurrentHashMap<>();

    public SyncProgress getProgress(Long userId) {
        return PROGRESS.getOrDefault(userId, new SyncProgress());
    }

    @Async
    public void syncAsync(User user, String timeRange) {
        SyncProgress progress = new SyncProgress();
        progress.setRunning(true);
        PROGRESS.put(Long.valueOf(user.getId()), progress);

        // 1. Fetch IDs
        List<String> messageIds = gmailService.fetchRelevantMessageIds(user, timeRange);
        progress.setTotal(messageIds.size());

        int newCount = 0;
        int processed = 0;

        for (String messageId : messageIds) {
            processed++;
            progress.setProcessed(processed);

            // 2. Skip existing
            if (rawEmailRepo.findByMessageIdAndUser(messageId, user).isPresent()) {
                continue;
            }

            // 3. Fetch data
            Map<String, Object> emailData = gmailService.fetchEmailData(user, messageId);

            // 4. Save Raw
            RawEmail raw = gmailService.buildRawEmail(user, messageId, emailData);
            rawEmailRepo.save(raw);

            // 5. Parse
            Transaction txn = gmailService.parseTransaction(raw, emailData);

            if (txn != null) {
                txn.setUser(user);
                transactionRepo.save(txn);
                raw.setParsed(true);
                rawEmailRepo.save(raw);
                newCount++;
                progress.setNewTransactions(newCount);
            }
        }
        progress.setRunning(false);
    }
}