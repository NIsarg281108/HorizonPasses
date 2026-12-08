package com.horizonpass.event;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

/**
 * Looks up a movie on TMDB by title and fills imageUrl + trailerUrl when missing.
 */
@Service
public class TmdbEnrichmentService {

    private final RestClient restClient;
    private final String apiKey;
    private final String imageBase;

    public TmdbEnrichmentService(
            @Value("${tmdb.api-key}") String apiKey,
            @Value("${tmdb.base-url}") String baseUrl,
            @Value("${tmdb.image-base}") String imageBase
    ) {
        this.apiKey = apiKey;
        this.imageBase = imageBase;
        this.restClient = RestClient.builder().baseUrl(baseUrl).build();
    }

    @SuppressWarnings("unchecked")
    public void enrichMovie(Event event) {
        if (apiKey == null || apiKey.isBlank()) return;
        if (event.getTitle() == null || event.getTitle().isBlank()) return;

        try {
            Map<String, Object> search = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/search/movie")
                            .queryParam("api_key", apiKey)
                            .queryParam("query", event.getTitle())
                            .build())
                    .retrieve()
                    .body(Map.class);

            if (search == null) return;
            List<Map<String, Object>> results = (List<Map<String, Object>>) search.get("results");
            if (results == null || results.isEmpty()) return;

            Map<String, Object> first = results.get(0);
            Integer tmdbId = first.get("id") instanceof Number n ? n.intValue() : null;
            event.setTmdbId(tmdbId);

            if ((event.getImageUrl() == null || event.getImageUrl().isBlank())
                    && first.get("poster_path") != null) {
                event.setImageUrl(imageBase + first.get("poster_path"));
            }

            if (tmdbId != null && (event.getTrailerUrl() == null || event.getTrailerUrl().isBlank())) {
                String trailer = fetchTrailer(tmdbId);
                if (trailer != null) event.setTrailerUrl(trailer);
            }
        } catch (Exception ignored) {
            // Non-fatal: event can still be saved without TMDB data
        }
    }

    @SuppressWarnings("unchecked")
    private String fetchTrailer(int tmdbId) {
        try {
            Map<String, Object> videos = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/movie/{id}/videos")
                            .queryParam("api_key", apiKey)
                            .build(tmdbId))
                    .retrieve()
                    .body(Map.class);

            if (videos == null) return null;
            List<Map<String, Object>> results = (List<Map<String, Object>>) videos.get("results");
            if (results == null) return null;

            for (Map<String, Object> v : results) {
                String site = String.valueOf(v.get("site"));
                String type = String.valueOf(v.get("type"));
                if ("YouTube".equalsIgnoreCase(site)
                        && ("Trailer".equalsIgnoreCase(type) || "Teaser".equalsIgnoreCase(type))) {
                    return "https://www.youtube.com/watch?v=" + v.get("key");
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    /** Public search endpoint helper */
    @SuppressWarnings("unchecked")
    public Map<String, Object> searchMovies(String query) {
        return restClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/search/movie")
                        .queryParam("api_key", apiKey)
                        .queryParam("query", query)
                        .build())
                .retrieve()
                .body(Map.class);
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> movieDetails(int tmdbId) {
        return restClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/movie/{id}")
                        .queryParam("api_key", apiKey)
                        .queryParam("append_to_response", "videos")
                        .build(tmdbId))
                .retrieve()
                .body(Map.class);
    }
}
