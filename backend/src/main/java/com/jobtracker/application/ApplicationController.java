package com.jobtracker.application;

import com.jobtracker.application.dto.ApplicationRequest;
import com.jobtracker.application.dto.ApplicationResponse;
import com.jobtracker.common.dto.PageResponse;
import com.jobtracker.security.AppUserDetails;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @PostMapping
    public ResponseEntity<ApplicationResponse> create(
            @AuthenticationPrincipal AppUserDetails principal,
            @Valid @RequestBody ApplicationRequest request) {
        ApplicationResponse response = applicationService.create(principal.getUser(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<PageResponse<ApplicationResponse>> list(
            @AuthenticationPrincipal AppUserDetails principal,
            @RequestParam(required = false) String company,
            @RequestParam(required = false) ApplicationStatus status,
            @PageableDefault(size = 20, sort = "appliedDate", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return ResponseEntity.ok(
                applicationService.list(principal.getUser(), company, status, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApplicationResponse> get(
            @AuthenticationPrincipal AppUserDetails principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(applicationService.get(principal.getUser(), id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApplicationResponse> update(
            @AuthenticationPrincipal AppUserDetails principal,
            @PathVariable Long id,
            @Valid @RequestBody ApplicationRequest request) {
        return ResponseEntity.ok(applicationService.update(principal.getUser(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal AppUserDetails principal,
            @PathVariable Long id) {
        applicationService.delete(principal.getUser(), id);
        return ResponseEntity.noContent().build();
    }
}
