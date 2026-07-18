package com.jobtracker.interview;

import com.jobtracker.interview.dto.InterviewRequest;
import com.jobtracker.interview.dto.InterviewResponse;
import com.jobtracker.security.AppUserDetails;
import jakarta.validation.Valid;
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
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/applications/{applicationId}/interviews")
public class InterviewController {

    private final InterviewService interviewService;

    public InterviewController(InterviewService interviewService) {
        this.interviewService = interviewService;
    }

    @PostMapping
    public ResponseEntity<InterviewResponse> create(
            @AuthenticationPrincipal AppUserDetails principal,
            @PathVariable Long applicationId,
            @Valid @RequestBody InterviewRequest request) {
        InterviewResponse response = interviewService.create(
                principal.getUser(), applicationId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<InterviewResponse>> list(
            @AuthenticationPrincipal AppUserDetails principal,
            @PathVariable Long applicationId) {
        return ResponseEntity.ok(interviewService.list(principal.getUser(), applicationId));
    }

    @GetMapping("/{interviewId}")
    public ResponseEntity<InterviewResponse> get(
            @AuthenticationPrincipal AppUserDetails principal,
            @PathVariable Long applicationId,
            @PathVariable Long interviewId) {
        return ResponseEntity.ok(
                interviewService.get(principal.getUser(), applicationId, interviewId));
    }

    @PutMapping("/{interviewId}")
    public ResponseEntity<InterviewResponse> update(
            @AuthenticationPrincipal AppUserDetails principal,
            @PathVariable Long applicationId,
            @PathVariable Long interviewId,
            @Valid @RequestBody InterviewRequest request) {
        return ResponseEntity.ok(
                interviewService.update(principal.getUser(), applicationId, interviewId, request));
    }

    @DeleteMapping("/{interviewId}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal AppUserDetails principal,
            @PathVariable Long applicationId,
            @PathVariable Long interviewId) {
        interviewService.delete(principal.getUser(), applicationId, interviewId);
        return ResponseEntity.noContent().build();
    }
}
