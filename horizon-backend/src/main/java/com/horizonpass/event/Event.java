package com.horizonpass.event;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "events")
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(nullable = false, length = 200)
    private String title;

    @NotBlank
    @Column(nullable = false, length = 60)
    private String category;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "event_date")
    private LocalDate date;

    @Column(name = "event_time", length = 20)
    private String time;

    @Column(length = 200)
    private String venue;

    @Column(precision = 10, scale = 2)
    private BigDecimal price;

    private Integer totalTickets;

    private Integer availableTickets;

    @Column(length = 1000)
    private String imageUrl;

    @Column(length = 120)
    private String imagePhotographerName;

    @Column(length = 500)
    private String imagePhotographerUrl;

    @Column(length = 500)
    private String imageSourceUrl;

    /** YouTube / TMDB trailer link */
    @Column(length = 1000)
    private String trailerUrl;

    /** TMDB movie id when category is Movies */
    private Integer tmdbId;

    @Column(columnDefinition = "TEXT")
    private String showtimes;

    @Column(columnDefinition = "TEXT")
    private String roomTypes;

    @Column(columnDefinition = "TEXT")
    private String facilities;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    public String getTime() { return time; }
    public void setTime(String time) { this.time = time; }

    public String getVenue() { return venue; }
    public void setVenue(String venue) { this.venue = venue; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public Integer getTotalTickets() { return totalTickets; }
    public void setTotalTickets(Integer totalTickets) { this.totalTickets = totalTickets; }

    public Integer getAvailableTickets() { return availableTickets; }
    public void setAvailableTickets(Integer availableTickets) { this.availableTickets = availableTickets; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getImagePhotographerName() { return imagePhotographerName; }
    public void setImagePhotographerName(String imagePhotographerName) { this.imagePhotographerName = imagePhotographerName; }

    public String getImagePhotographerUrl() { return imagePhotographerUrl; }
    public void setImagePhotographerUrl(String imagePhotographerUrl) { this.imagePhotographerUrl = imagePhotographerUrl; }

    public String getImageSourceUrl() { return imageSourceUrl; }
    public void setImageSourceUrl(String imageSourceUrl) { this.imageSourceUrl = imageSourceUrl; }

    public String getTrailerUrl() { return trailerUrl; }
    public void setTrailerUrl(String trailerUrl) { this.trailerUrl = trailerUrl; }

    public Integer getTmdbId() { return tmdbId; }
    public void setTmdbId(Integer tmdbId) { this.tmdbId = tmdbId; }

    public String getShowtimes() { return showtimes; }
    public void setShowtimes(String showtimes) { this.showtimes = showtimes; }

    public String getRoomTypes() { return roomTypes; }
    public void setRoomTypes(String roomTypes) { this.roomTypes = roomTypes; }

    public String getFacilities() { return facilities; }
    public void setFacilities(String facilities) { this.facilities = facilities; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
