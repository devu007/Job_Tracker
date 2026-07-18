package com.jobtracker.interview.dto;

import com.jobtracker.interview.Interview;
import com.jobtracker.interview.InterviewMode;
import com.jobtracker.interview.InterviewStatus;
import com.jobtracker.interview.InterviewType;

import java.time.Instant;

public record InterviewResponse(
        Long id,
        Long applicationId,
        Integer roundNumber,
        InterviewType interviewType,
        InterviewStatus status,
        Instant scheduledAt,
        Integer durationMinutes,
        InterviewMode mode,
        String location,
        String meetingLink,
        String interviewer,
        String feedback,
        String notes,
        Instant createdAt,
        Instant updatedAt
) {
    public static InterviewResponse from(Interview interview) {
        return from(interview, interview.getApplication().getId());
    }

    public static InterviewResponse from(Interview interview, Long applicationId) {
        return new InterviewResponse(
                interview.getId(),
                applicationId,
                interview.getRoundNumber(),
                interview.getInterviewType(),
                interview.getStatus(),
                interview.getScheduledAt(),
                interview.getDurationMinutes(),
                interview.getMode(),
                interview.getLocation(),
                interview.getMeetingLink(),
                interview.getInterviewer(),
                interview.getFeedback(),
                interview.getNotes(),
                interview.getCreatedAt(),
                interview.getUpdatedAt()
        );
    }
}
