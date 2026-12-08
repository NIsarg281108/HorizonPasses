package com.horizonpass.event;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class UnsplashServiceTest {

    @Test
    void reportsMissingAccessKeyWithoutCallingUnsplash() {
        UnsplashService service = new UnsplashService("");

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.search("theatre", 8)
        );

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, error.getStatusCode());
    }

    @Test
    void rejectsExternalDownloadLocationsBeforeMakingARequest() {
        UnsplashService service = new UnsplashService("test-key");

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.trackDownload("https://example.com/anything")
        );

        assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
    }
}
