package com.jobtracker.application.dto;

import com.jobtracker.application.ApplicationStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.hibernate.validator.constraints.URL;

import java.time.LocalDate;

public record ApplicationRequest(
        @NotBlank(message = "Company is required")
        @Size(max = 255, message = "Company must be at most 255 characters")
        String company,

        @NotBlank(message = "Job title is required")
        @Size(max = 255, message = "Job title must be at most 255 characters")
        String jobTitle,

        @NotNull(message = "Status is required")
        ApplicationStatus status,

        @Size(max = 255, message = "Location must be at most 255 characters")
        String location,

        @URL(message = "Job URL must be a valid URL")
        @Size(max = 2048, message = "Job URL must be at most 2048 characters")
        String jobUrl,

        @Size(max = 255, message = "Source must be at most 255 characters")
        String source,

        @Size(max = 255, message = "Salary must be at most 255 characters")
        String salary,

        LocalDate appliedDate,

        @Size(max = 10000, message = "Notes must be at most 10000 characters")
        String notes
) {
}
