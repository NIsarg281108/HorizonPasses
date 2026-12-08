package com.horizonpass.event;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/admin/unsplash")
public class UnsplashController {

    private final UnsplashService unsplashService;

    public UnsplashController(UnsplashService unsplashService) {
        this.unsplashService = unsplashService;
    }

    @GetMapping("/search")
    public List<UnsplashService.Photo> search(
            @RequestParam(name = "query") @NotBlank @Size(max = 100) String query,
            @RequestParam(name = "perPage", defaultValue = "8") int perPage
    ) {
        if (query.isBlank() || query.length() > 100 || perPage < 1 || perPage > 12) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Unsplash search parameters");
        }
        return unsplashService.search(query.trim(), perPage);
    }

    @PostMapping("/download")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void trackDownload(@Valid @RequestBody DownloadRequest request) {
        unsplashService.trackDownload(request.downloadLocation());
    }

    public record DownloadRequest(@NotBlank String downloadLocation) {}
}
