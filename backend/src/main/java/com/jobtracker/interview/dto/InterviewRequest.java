package com.jobtracker.interview.dto;

import com.jobtracker.interview.InterviewMode;
import com.jobtracker.interview.InterviewStatus;
import com.jobtracker.interview.InterviewType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.hibernate.validator.constraints.URL;

import java.time.Instant;

public record InterviewRequest(
        @NotNull(message = "Round number is required")
        @Min(value = 1, message = "Round number must be at least 1")
        @Max(value = 50, message = "Round number must be at most 50")
        Integer roundNumber,

        @NotNull(message = "Interview type is required")
        InterviewType interviewType,

        @NotNull(message = "Status is required")
        InterviewStatus status,

        Instant scheduledAt,

        @Min(value = 1, message = "Duration must be at least 1 minute")
        @Max(value = 480, message = "Duration must be at most 480 minutes")
        Integer durationMinutes,

        InterviewMode mode,

        @Size(max = 255, message = "Location must be at most 255 characters")
        String location,

        @URL(message = "Meeting link must be a valid URL")
        @Size(max = 2048, message = "Meeting link must be at most 2048 characters")
        String meetingLink,

        @Size(max = 255, message = "Interviewer must be at most 255 characters")
        String interviewer,

        @Size(max = 10000, message = "Feedback must be at most 10000 characters")
        String feedback,

        @Size(max = 10000, message = "Notes must be at most 10000 characters")
        String notes
) {
}
