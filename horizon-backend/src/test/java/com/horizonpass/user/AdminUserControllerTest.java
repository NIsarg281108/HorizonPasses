package com.horizonpass.user;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Sort;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AdminUserControllerTest {

    @Test
    void listsUserSummariesWithPublicAccountFields() {
        UserRepository userRepository = mock(UserRepository.class);
        LocalDateTime createdAt = LocalDateTime.of(2026, 12, 1, 10, 30);
        Sort sort = Sort.by(Sort.Direction.ASC, "id");
        User user = new User();
        user.setId(7L);
        user.setName("A User");
        user.setEmail("user@example.com");
        user.setPassword("encoded-password");
        user.setPhone("9876543210");
        user.setAge(25);
        user.setRole("user");
        user.setCreatedAt(createdAt);
        when(userRepository.findAll(sort)).thenReturn(List.of(user));

        AdminUserController controller = new AdminUserController(userRepository);
        List<AdminUserController.UserSummary> users = controller.listUsers();
        AdminUserController.UserSummary summary = users.get(0);

        assertEquals(1, users.size());
        assertEquals(7L, summary.id());
        assertEquals("user@example.com", summary.email());
        assertEquals(createdAt, summary.createdAt());
    }
}
