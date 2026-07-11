package com.jobtracker.application.dto;

import com.jobtracker.application.Application;
import com.jobtracker.application.ApplicationStatus;

import java.time.Instant;
import java.time.LocalDate;

public record ApplicationResponse(
        Long id,
        String company,
        String jobTitle,
        ApplicationStatus status,
        String location,
        String jobUrl,
        String source,
        String salary,
        LocalDate appliedDate,
        String notes,
        Instant createdAt,
        Instant updatedAt
) {
    public static ApplicationResponse from(Application application) {
        return new ApplicationResponse(
                application.getId(),
                application.getCompany(),
                application.getJobTitle(),
                application.getStatus(),
                application.getLocation(),
                application.getJobUrl(),
                application.getSource(),
                application.getSalary(),
                application.getAppliedDate(),
                application.getNotes(),
                application.getCreatedAt(),
                application.getUpdatedAt()
        );
    }
}
