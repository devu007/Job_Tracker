package com.jobtracker.interview;

import com.jobtracker.application.Application;
import com.jobtracker.application.ApplicationRepository;
import com.jobtracker.application.ApplicationStatus;
import com.jobtracker.common.exception.NotFoundException;
import com.jobtracker.interview.dto.InterviewRequest;
import com.jobtracker.interview.dto.InterviewResponse;
import com.jobtracker.user.Role;
import com.jobtracker.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InterviewServiceTest {

    @Mock
    private InterviewRepository interviewRepository;

    @Mock
    private ApplicationRepository applicationRepository;

    @InjectMocks
    private InterviewService interviewService;

    private User owner;
    private Application application;

    @BeforeEach
    void setUp() {
        owner = User.builder()
                .id(1L)
                .email("owner@example.com")
                .passwordHash("hashed")
                .fullName("Owner")
                .role(Role.USER)
                .build();

        application = Application.builder()
                .id(10L)
                .user(owner)
                .company("Acme")
                .jobTitle("Backend Engineer")
                .status(ApplicationStatus.INTERVIEWING)
                .build();
    }

    @Test
    void createTrimsFieldsAndPersists() {
        when(applicationRepository.findByIdAndUserId(10L, 1L))
                .thenReturn(Optional.of(application));
        when(interviewRepository.save(any(Interview.class))).thenAnswer(inv -> {
            Interview i = inv.getArgument(0);
            i.setId(100L);
            return i;
        });

        InterviewRequest request = new InterviewRequest(
                1, InterviewType.TECHNICAL, InterviewStatus.SCHEDULED,
                Instant.parse("2026-08-01T10:00:00Z"), 60,
                InterviewMode.REMOTE, "  ", "https://meet.example.com/abc",
                "  Jane Doe  ", null, "  prep DSA  ");

        InterviewResponse response = interviewService.create(owner, 10L, request);

        ArgumentCaptor<Interview> captor = ArgumentCaptor.forClass(Interview.class);
        verify(interviewRepository).save(captor.capture());
        Interview saved = captor.getValue();

        assertThat(saved.getApplication()).isSameAs(application);
        assertThat(saved.getRoundNumber()).isEqualTo(1);
        assertThat(saved.getInterviewType()).isEqualTo(InterviewType.TECHNICAL);
        assertThat(saved.getLocation()).isNull();
        assertThat(saved.getInterviewer()).isEqualTo("Jane Doe");
        assertThat(saved.getNotes()).isEqualTo("prep DSA");
        assertThat(response.id()).isEqualTo(100L);
        assertThat(response.applicationId()).isEqualTo(10L);
    }

    @Test
    void createThrowsNotFoundWhenApplicationNotOwned() {
        when(applicationRepository.findByIdAndUserId(99L, 1L))
                .thenReturn(Optional.empty());

        InterviewRequest request = new InterviewRequest(
                1, InterviewType.HR, InterviewStatus.SCHEDULED,
                null, null, null, null, null, null, null, null);

        assertThatThrownBy(() -> interviewService.create(owner, 99L, request))
                .isInstanceOf(NotFoundException.class);
        verify(interviewRepository, never()).save(any());
    }

    @Test
    void listReturnsInterviewsForOwnedApplication() {
        when(applicationRepository.findByIdAndUserId(10L, 1L))
                .thenReturn(Optional.of(application));
        when(interviewRepository.findByApplicationIdOrderByRoundNumberAsc(10L))
                .thenReturn(List.of(sampleInterview(1L, 1), sampleInterview(2L, 2)));

        List<InterviewResponse> result = interviewService.list(owner, 10L);

        assertThat(result).hasSize(2);
        assertThat(result.get(0).roundNumber()).isEqualTo(1);
        assertThat(result.get(1).roundNumber()).isEqualTo(2);
    }

    @Test
    void getReturnsInterview() {
        when(applicationRepository.findByIdAndUserId(10L, 1L))
                .thenReturn(Optional.of(application));
        when(interviewRepository.findByIdAndApplicationId(5L, 10L))
                .thenReturn(Optional.of(sampleInterview(5L, 1)));

        InterviewResponse response = interviewService.get(owner, 10L, 5L);

        assertThat(response.id()).isEqualTo(5L);
        assertThat(response.interviewType()).isEqualTo(InterviewType.TECHNICAL);
    }

    @Test
    void getThrowsNotFoundWhenInterviewMissing() {
        when(applicationRepository.findByIdAndUserId(10L, 1L))
                .thenReturn(Optional.of(application));
        when(interviewRepository.findByIdAndApplicationId(99L, 10L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> interviewService.get(owner, 10L, 99L))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void updateModifiesInterview() {
        Interview existing = sampleInterview(5L, 1);
        when(applicationRepository.findByIdAndUserId(10L, 1L))
                .thenReturn(Optional.of(application));
        when(interviewRepository.findByIdAndApplicationId(5L, 10L))
                .thenReturn(Optional.of(existing));
        when(interviewRepository.save(any(Interview.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        InterviewRequest request = new InterviewRequest(
                2, InterviewType.SYSTEM_DESIGN, InterviewStatus.COMPLETED,
                Instant.parse("2026-08-05T14:00:00Z"), 90,
                InterviewMode.ONSITE, "NYC Office", null,
                "John Smith", "Strong problem solving", "went well");

        InterviewResponse response = interviewService.update(owner, 10L, 5L, request);

        assertThat(response.roundNumber()).isEqualTo(2);
        assertThat(response.interviewType()).isEqualTo(InterviewType.SYSTEM_DESIGN);
        assertThat(response.status()).isEqualTo(InterviewStatus.COMPLETED);
        assertThat(existing.getInterviewer()).isEqualTo("John Smith");
        assertThat(existing.getFeedback()).isEqualTo("Strong problem solving");
    }

    @Test
    void deleteRemovesInterview() {
        Interview existing = sampleInterview(5L, 1);
        when(applicationRepository.findByIdAndUserId(10L, 1L))
                .thenReturn(Optional.of(application));
        when(interviewRepository.findByIdAndApplicationId(5L, 10L))
                .thenReturn(Optional.of(existing));

        interviewService.delete(owner, 10L, 5L);

        verify(interviewRepository).delete(existing);
    }

    @Test
    void deleteThrowsNotFoundWhenApplicationNotOwned() {
        when(applicationRepository.findByIdAndUserId(99L, 1L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> interviewService.delete(owner, 99L, 5L))
                .isInstanceOf(NotFoundException.class);
        verify(interviewRepository, never()).delete(any());
    }

    private Interview sampleInterview(Long id, int round) {
        return Interview.builder()
                .id(id)
                .application(application)
                .roundNumber(round)
                .interviewType(InterviewType.TECHNICAL)
                .status(InterviewStatus.SCHEDULED)
                .scheduledAt(Instant.parse("2026-08-01T10:00:00Z"))
                .durationMinutes(60)
                .mode(InterviewMode.REMOTE)
                .build();
    }
}
