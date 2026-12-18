package com.horizonpass.event;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/events")
public class EventController {

    private final EventRepository repo;
    private final TmdbEnrichmentService tmdbEnrichmentService;

    public EventController(EventRepository repo, TmdbEnrichmentService tmdbEnrichmentService) {
        this.repo = repo;
        this.tmdbEnrichmentService = tmdbEnrichmentService;
    }

    @GetMapping
    public List<Event> list(@RequestParam(required = false) String category) {
        if (category != null && !category.isBlank()) {
            return repo.findByCategoryIgnoreCase(category);
        }
        return repo.findAll();
    }

    @GetMapping("/{id}")
    public Event one(@PathVariable Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Event id is required");
        }
        long eventId = id;
        return repo.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public Event create(@Valid @RequestBody Event body) {
        rejectInlineImageData(body.getImageUrl());
        if (body.getAvailableTickets() == null && body.getTotalTickets() != null) {
            body.setAvailableTickets(body.getTotalTickets());
        }
        // Auto-fetch TMDB poster + trailer for Movies when missing
        if ("Movies".equalsIgnoreCase(body.getCategory())) {
            tmdbEnrichmentService.enrichMovie(body);
        }
        return repo.save(body);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Event update(@PathVariable Long id, @Valid @RequestBody Event body) {
        rejectInlineImageData(body.getImageUrl());
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Event id is required");
        }
        long eventId = id;
        Event existing = repo.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));

        existing.setTitle(body.getTitle());
        existing.setCategory(body.getCategory());
        existing.setDescription(body.getDescription());
        existing.setDate(body.getDate());
        existing.setTime(body.getTime());
        existing.setVenue(body.getVenue());
        existing.setPrice(body.getPrice());
        existing.setTotalTickets(body.getTotalTickets());
        existing.setAvailableTickets(body.getAvailableTickets());
        existing.setImageUrl(body.getImageUrl());
        existing.setImagePhotographerName(body.getImagePhotographerName());
        existing.setImagePhotographerUrl(body.getImagePhotographerUrl());
        existing.setImageSourceUrl(body.getImageSourceUrl());
        existing.setTrailerUrl(body.getTrailerUrl());
        existing.setTmdbId(body.getTmdbId());
        existing.setShowtimes(body.getShowtimes());
        existing.setRoomTypes(body.getRoomTypes());
        existing.setFacilities(body.getFacilities());

        if ("Movies".equalsIgnoreCase(existing.getCategory())
                && (existing.getImageUrl() == null || existing.getImageUrl().isBlank()
                || existing.getTrailerUrl() == null || existing.getTrailerUrl().isBlank())) {
            tmdbEnrichmentService.enrichMovie(existing);
        }

        return repo.save(existing);
    }

    private static void rejectInlineImageData(String imageUrl) {
        if (imageUrl != null && imageUrl.stripLeading().toLowerCase(Locale.ROOT).startsWith("data:image/")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Inline image data cannot be stored. Use an external image URL instead."
            );
        }
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Event id is required");
        }
        long eventId = id;
        if (!repo.existsById(eventId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found");
        }
        repo.deleteById(eventId);
    }
}
