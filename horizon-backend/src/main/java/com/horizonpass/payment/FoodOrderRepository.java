package com.horizonpass.payment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FoodOrderRepository extends JpaRepository<FoodOrder, Long> {
    List<FoodOrder> findByUserIdAndStatusOrderByCreatedAtDesc(Long userId, String status);
    Optional<FoodOrder> findByPaymentId(Long paymentId);
}
