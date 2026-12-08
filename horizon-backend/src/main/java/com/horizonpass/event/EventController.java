package com.horizonpass.event;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/events")
public class EventController {

    private final EventRepository repo;

    public EventController(EventRepository repo) {
        this.repo = repo;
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
        return repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Event create(@Valid @RequestBody Event body) {
        if (body.getAvailableTickets() == null && body.getTotalTickets() != null) {
            body.setAvailableTickets(body.getTotalTickets());
        }
        return repo.save(body);
    }

    @PutMapping("/{id}")
    public Event update(@PathVariable Long id, @Valid @RequestBody Event body) {
        Event existing = repo.findById(id)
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
        existing.setShowtimes(body.getShowtimes());
        existing.setRoomTypes(body.getRoomTypes());
        existing.setFacilities(body.getFacilities());

        return repo.save(existing);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        if (!repo.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found");
        }
        repo.deleteById(id);
    }
}