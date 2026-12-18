package com.horizonpass.user;

import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private final UserRepository userRepository;

    public AdminUserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public record UserSummary(
            Long id,
            String name,
            String email,
            String phone,
            Integer age,
            String role,
            LocalDateTime createdAt
    ) {}

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserSummary> listUsers() {
        return userRepository.findAll(Sort.by(Sort.Direction.ASC, "id")).stream()
                .map(user -> new UserSummary(
                        user.getId(),
                        user.getName(),
                        user.getEmail(),
                        user.getPhone(),
                        user.getAge(),
                        user.getRole(),
                        user.getCreatedAt()
                ))
                .toList();
    }
}
