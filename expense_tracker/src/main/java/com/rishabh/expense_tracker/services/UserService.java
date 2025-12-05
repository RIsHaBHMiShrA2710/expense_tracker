package com.rishabh.expense_tracker.services;

import com.rishabh.expense_tracker.model.User;
import com.rishabh.expense_tracker.repo.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class UserService {
    @Autowired
    UserRepo repo;

    public User saveUser(User user) {
        return repo.save(user);
    }
}
