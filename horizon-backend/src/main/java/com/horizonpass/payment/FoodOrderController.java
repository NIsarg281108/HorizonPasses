package com.horizonpass.payment;

import com.horizonpass.user.User;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/food-orders")
public class FoodOrderController {

    private final FoodOrderService foodOrderService;

    public FoodOrderController(FoodOrderService foodOrderService) {
        this.foodOrderService = foodOrderService;
    }

    @GetMapping("/my")
    public List<FoodOrder> myOrders(Authentication auth) {
        User user = (User) auth.getPrincipal();
        return foodOrderService.findMine(user.getId());
    }
}
