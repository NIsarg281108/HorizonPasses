package com.horizonpass.event;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class EventControllerImageStorageTest {

    @Test
    void rejectsInlineImageDataForEventCreateAndUpdate() {
        EventController controller = new EventController(null, null);
        Event event = new Event();
        event.setImageUrl("data:image/png;base64,not-stored");

        ResponseStatusException createError = assertThrows(
                ResponseStatusException.class,
                () -> controller.create(event)
        );
        ResponseStatusException updateError = assertThrows(
                ResponseStatusException.class,
                () -> controller.update(1L, event)
        );

        assertEquals(HttpStatus.BAD_REQUEST, createError.getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, updateError.getStatusCode());
    }
}
