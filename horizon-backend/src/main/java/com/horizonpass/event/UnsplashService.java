package com.horizonpass.event;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.util.List;
import java.util.Objects;

@Service
public class UnsplashService {

    private final RestClient restClient;
    private final String accessKey;

    public UnsplashService(@Value("${unsplash.access-key:}") String accessKey) {
        this.accessKey = accessKey;
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://api.unsplash.com")
                .defaultHeader("Accept-Version", "v1");
        if (accessKey != null && !accessKey.isBlank()) {
            builder.defaultHeader("Authorization", "Client-ID " + accessKey);
        }
        this.restClient = builder.build();
    }

    public List<Photo> search(String query, int perPage) {
        requireAccessKey();
        SearchResponse response;
        try {
            response = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/search/photos")
                            .queryParam("query", query)
                            .queryParam("per_page", perPage)
                            .queryParam("orientation", "landscape")
                            .build())
                    .retrieve()
                    .body(SearchResponse.class);
        } catch (RestClientResponseException ex) {
            throw upstreamFailure(ex);
        }
        if (response == null || response.results() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Unsplash returned an invalid response");
        }

        return response.results().stream()
                .filter(photo -> photo != null
                        && photo.urls() != null
                        && photo.user() != null
                        && photo.user().links() != null
                        && photo.links() != null
                        && hasText(photo.urls().regular())
                        && hasText(photo.urls().small())
                        && hasText(photo.user().name())
                        && hasText(photo.user().links().html())
                        && hasText(photo.links().html())
                        && hasText(photo.links().downloadLocation()))
                .map(photo -> new Photo(
                        photo.id(),
                        photo.urls().regular(),
                        photo.urls().small(),
                        photo.user().name(),
                        addAttributionParameters(photo.user().links().html()),
                        addAttributionParameters(photo.links().html()),
                        photo.links().downloadLocation()
                ))
                .toList();
    }

    public void trackDownload(String downloadLocation) {
        requireAccessKey();
        URI uri;
        try {
            uri = URI.create(downloadLocation);
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Unsplash download URL");
        }
        if (!"https".equalsIgnoreCase(uri.getScheme())
                || !"api.unsplash.com".equalsIgnoreCase(uri.getHost())
                || uri.getPort() != -1
                || uri.getUserInfo() != null
                || uri.getRawQuery() != null
                || uri.getRawFragment() != null
                || uri.getPath() == null
                || !uri.getPath().matches("/photos/[A-Za-z0-9_-]+/download")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Unsplash download URL");
        }
        try {
            restClient.get().uri(uri).retrieve().toBodilessEntity();
        } catch (RestClientResponseException ex) {
            throw upstreamFailure(ex);
        }
    }

    private void requireAccessKey() {
        if (accessKey == null || accessKey.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Unsplash API is not configured. Set UNSPLASH_ACCESS_KEY in your Windows user environment, then restart the launcher."
            );
        }
    }

    private static ResponseStatusException upstreamFailure(RestClientResponseException ex) {
        return new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Unsplash request failed with status " + ex.getStatusCode().value(),
                ex
        );
    }

    private static String addAttributionParameters(String url) {
        String nonNullUrl = Objects.requireNonNull(url, "Unsplash download URL is required");
        return UriComponentsBuilder.fromUriString(nonNullUrl)
                .queryParam("utm_source", "horizonpass")
                .queryParam("utm_medium", "referral")
                .build()
                .toUriString();
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    public record Photo(
            String id,
            String imageUrl,
            String thumbnailUrl,
            String photographerName,
            String photographerUrl,
            String sourceUrl,
            String downloadLocation
    ) {}

    private record SearchResponse(List<ApiPhoto> results) {}

    private record ApiPhoto(ApiPhotoUrls urls, ApiPhotoUser user, ApiPhotoLinks links, String id) {}

    private record ApiPhotoUrls(String regular, String small) {}

    private record ApiPhotoUser(String name, ApiPhotoUserLinks links) {}

    private record ApiPhotoUserLinks(String html) {}

    private record ApiPhotoLinks(String html, String downloadLocation) {}
}
