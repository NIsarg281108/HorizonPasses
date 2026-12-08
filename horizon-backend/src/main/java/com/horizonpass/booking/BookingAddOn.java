package com.horizonpass.booking;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.math.BigDecimal;

@Embeddable
public class BookingAddOn {

    @Column(name = "item_id", nullable = false, length = 20)
    private String itemId;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 40)
    private String category;

    @Column(nullable = false)
    private Integer quantity;

    @Column(name = "unit_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;

    protected BookingAddOn() {}

    public BookingAddOn(
            String itemId,
            String name,
            String category,
            Integer quantity,
            BigDecimal unitPrice
    ) {
        this.itemId = itemId;
        this.name = name;
        this.category = category;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
    }

    public String getItemId() { return itemId; }
    public String getName() { return name; }
    public String getCategory() { return category; }
    public Integer getQuantity() { return quantity; }
    public BigDecimal getUnitPrice() { return unitPrice; }
}
