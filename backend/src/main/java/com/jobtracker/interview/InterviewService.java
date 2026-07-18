package com.jobtracker.interview;

import com.jobtracker.application.Application;
import com.jobtracker.application.ApplicationRepository;
import com.jobtracker.common.exception.NotFoundException;
import com.jobtracker.interview.dto.InterviewRequest;
import com.jobtracker.interview.dto.InterviewResponse;
import com.jobtracker.user.User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class InterviewService {

    private final InterviewRepository interviewRepository;
    private final ApplicationRepository applicationRepository;

    public InterviewService(InterviewRepository interviewRepository,
                            ApplicationRepository applicationRepository) {
        this.interviewRepository = interviewRepository;
        this.applicationRepository = applicationRepository;
    }

    @Transactional
    public InterviewResponse create(User owner, Long applicationId, InterviewRequest request) {
        Application application = requireOwnedApplication(owner, applicationId);

        Interview interview = Interview.builder()
                .application(application)
                .roundNumber(request.roundNumber())
                .interviewType(request.interviewType())
                .status(request.status())
                .scheduledAt(request.scheduledAt())
                .durationMinutes(request.durationMinutes())
                .mode(request.mode())
                .location(trimToNull(request.location()))
                .meetingLink(trimToNull(request.meetingLink()))
                .interviewer(trimToNull(request.interviewer()))
                .feedback(trimToNull(request.feedback()))
                .notes(trimToNull(request.notes()))
                .build();

        return InterviewResponse.from(interviewRepository.save(interview), applicationId);
    }

    @Transactional(readOnly = true)
    public List<InterviewResponse> list(User owner, Long applicationId) {
        requireOwnedApplication(owner, applicationId);
        return interviewRepository.findByApplicationIdOrderByRoundNumberAsc(applicationId)
                .stream()
                .map(i -> InterviewResponse.from(i, applicationId))
                .toList();
    }

    @Transactional(readOnly = true)
    public InterviewResponse get(User owner, Long applicationId, Long interviewId) {
        requireOwnedApplication(owner, applicationId);
        return InterviewResponse.from(requireInterview(applicationId, interviewId), applicationId);
    }

    @Transactional
    public InterviewResponse update(User owner, Long applicationId, Long interviewId,
                                    InterviewRequest request) {
        requireOwnedApplication(owner, applicationId);
        Interview interview = requireInterview(applicationId, interviewId);

        interview.setRoundNumber(request.roundNumber());
        interview.setInterviewType(request.interviewType());
        interview.setStatus(request.status());
        interview.setScheduledAt(request.scheduledAt());
        interview.setDurationMinutes(request.durationMinutes());
        interview.setMode(request.mode());
        interview.setLocation(trimToNull(request.location()));
        interview.setMeetingLink(trimToNull(request.meetingLink()));
        interview.setInterviewer(trimToNull(request.interviewer()));
        interview.setFeedback(trimToNull(request.feedback()));
        interview.setNotes(trimToNull(request.notes()));

        return InterviewResponse.from(interviewRepository.save(interview), applicationId);
    }

    @Transactional
    public void delete(User owner, Long applicationId, Long interviewId) {
        requireOwnedApplication(owner, applicationId);
        Interview interview = requireInterview(applicationId, interviewId);
        interviewRepository.delete(interview);
    }

    private Application requireOwnedApplication(User owner, Long applicationId) {
        return applicationRepository.findByIdAndUserId(applicationId, owner.getId())
                .orElseThrow(() -> new NotFoundException("Application not found"));
    }

    private Interview requireInterview(Long applicationId, Long interviewId) {
        return interviewRepository.findByIdAndApplicationId(interviewId, applicationId)
                .orElseThrow(() -> new NotFoundException("Interview not found"));
    }

    private static String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
