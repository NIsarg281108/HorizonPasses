package com.horizonpass.event;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Looks up a movie on TMDB by title and fills imageUrl, trailerUrl, and tmdbId.
 */
@Service
public class TmdbEnrichmentService {

    private static final Logger log = LoggerFactory.getLogger(TmdbEnrichmentService.class);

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
        this.restClient = RestClient.builder()
                .baseUrl(Objects.requireNonNull(baseUrl, "tmdb.base-url must be configured"))
                .build();
    }

    public void enrichMovie(Event event) {
        enrichMovie(event, false);
    }

    @SuppressWarnings("unchecked")
    public void enrichMovie(Event event, boolean replaceExistingMedia) {
        if (apiKey == null || apiKey.isBlank()) {
            log.warn("TMDB_API_KEY is not configured; movie media was not enriched for '{}'.", event.getTitle());
            return;
        }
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

            if ((replaceExistingMedia || event.getImageUrl() == null || event.getImageUrl().isBlank())
                    && first.get("poster_path") != null) {
                event.setImageUrl(imageBase + first.get("poster_path"));
            }

            if (tmdbId != null && (replaceExistingMedia || event.getTrailerUrl() == null || event.getTrailerUrl().isBlank())) {
                String trailer = fetchTrailer(tmdbId);
                if (trailer != null) event.setTrailerUrl(trailer);
            }
        } catch (RestClientException ex) {
            log.warn("TMDB lookup failed for '{}': {}", event.getTitle(), ex.getMessage());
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
        } catch (RestClientException ex) {
            log.warn("TMDB trailer lookup failed for movie {}: {}", tmdbId, ex.getMessage());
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
