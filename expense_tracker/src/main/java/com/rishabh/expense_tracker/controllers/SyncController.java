package com.rishabh.expense_tracker.controllers;

import com.rishabh.expense_tracker.model.SyncProgress;
import com.rishabh.expense_tracker.model.User;
import com.rishabh.expense_tracker.repo.UserRepo;
import com.rishabh.expense_tracker.services.SyncService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/sync")
@RequiredArgsConstructor
public class SyncController {

    private final SyncService syncService;
    private final UserRepo userRepo;

    @PostMapping
    public ResponseEntity<?> startSync(
            Principal principal,
            @RequestParam(defaultValue = "1M") String timeRange
    ) {
        User user = userRepo.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        syncService.syncAsync(user, timeRange);
        return ResponseEntity.ok("Sync started for range: " + timeRange);
    }

    @GetMapping("/status")
    public ResponseEntity<SyncProgress> getStatus(Principal principal) {
        User user = userRepo.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
        return ResponseEntity.ok(syncService.getProgress(Long.valueOf(user.getId())));
    }
}