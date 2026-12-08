package com.horizonpass.tmdb;

import com.horizonpass.event.TmdbEnrichmentService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/tmdb")
public class TmdbController {

    private final TmdbEnrichmentService tmdb;

    public TmdbController(TmdbEnrichmentService tmdb) {
        this.tmdb = tmdb;
    }

    @GetMapping("/search")
    public Map<String, Object> search(@RequestParam String q) {
        return tmdb.searchMovies(q);
    }

    @GetMapping("/movie/{id}")
    public Map<String, Object> details(@PathVariable int id) {
        return tmdb.movieDetails(id);
    }
}
