package com.jobtracker.application;

import com.jobtracker.application.dto.ApplicationRequest;
import com.jobtracker.application.dto.ApplicationResponse;
import com.jobtracker.common.dto.PageResponse;
import com.jobtracker.common.exception.NotFoundException;
import com.jobtracker.user.Role;
import com.jobtracker.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ApplicationServiceTest {

    @Mock
    private ApplicationRepository applicationRepository;

    @InjectMocks
    private ApplicationService applicationService;

    private User owner;

    @BeforeEach
    void setUp() {
        owner = User.builder()
                .id(1L)
                .email("owner@example.com")
                .passwordHash("hashed")
                .fullName("Owner")
                .role(Role.USER)
                .build();
    }

    @Test
    void createTrimsFieldsAndPersistsForOwner() {
        ApplicationRequest request = new ApplicationRequest(
                "  Acme  ", "  Backend Engineer ", ApplicationStatus.APPLIED,
                " Remote ", "https://acme.example/jobs/1", "LinkedIn", "20 LPA",
                LocalDate.of(2026, 1, 15), "  first round scheduled  ");
        when(applicationRepository.save(any(Application.class))).thenAnswer(inv -> {
            Application a = inv.getArgument(0);
            a.setId(10L);
            return a;
        });

        ApplicationResponse response = applicationService.create(owner, request);

        ArgumentCaptor<Application> captor = ArgumentCaptor.forClass(Application.class);
        verify(applicationRepository).save(captor.capture());
        Application saved = captor.getValue();

        assertThat(saved.getUser()).isSameAs(owner);
        assertThat(saved.getCompany()).isEqualTo("Acme");
        assertThat(saved.getJobTitle()).isEqualTo("Backend Engineer");
        assertThat(saved.getLocation()).isEqualTo("Remote");
        assertThat(saved.getNotes()).isEqualTo("first round scheduled");
        assertThat(response.id()).isEqualTo(10L);
        assertThat(response.status()).isEqualTo(ApplicationStatus.APPLIED);
    }

    @Test
    void createConvertsBlankOptionalFieldsToNull() {
        ApplicationRequest request = new ApplicationRequest(
                "Acme", "Engineer", ApplicationStatus.SAVED,
                "  ", "", "  ", "", null, "   ");
        when(applicationRepository.save(any(Application.class))).thenAnswer(inv -> inv.getArgument(0));

        applicationService.create(owner, request);

        ArgumentCaptor<Application> captor = ArgumentCaptor.forClass(Application.class);
        verify(applicationRepository).save(captor.capture());
        Application saved = captor.getValue();
        assertThat(saved.getLocation()).isNull();
        assertThat(saved.getJobUrl()).isNull();
        assertThat(saved.getSource()).isNull();
        assertThat(saved.getSalary()).isNull();
        assertThat(saved.getNotes()).isNull();
    }

    @Test
    void getReturnsOwnedApplication() {
        Application application = sampleApplication(5L);
        when(applicationRepository.findByIdAndUserId(5L, 1L)).thenReturn(Optional.of(application));

        ApplicationResponse response = applicationService.get(owner, 5L);

        assertThat(response.id()).isEqualTo(5L);
        assertThat(response.company()).isEqualTo("Acme");
    }

    @Test
    void getThrowsNotFoundWhenNotOwnedOrMissing() {
        when(applicationRepository.findByIdAndUserId(99L, 1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> applicationService.get(owner, 99L))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void updateModifiesOwnedApplication() {
        Application application = sampleApplication(7L);
        when(applicationRepository.findByIdAndUserId(7L, 1L)).thenReturn(Optional.of(application));
        when(applicationRepository.save(any(Application.class))).thenAnswer(inv -> inv.getArgument(0));

        ApplicationRequest request = new ApplicationRequest(
                "Globex", "Staff Engineer", ApplicationStatus.INTERVIEWING,
                "NYC", null, "Referral", "30 LPA", LocalDate.of(2026, 2, 1), "onsite");

        ApplicationResponse response = applicationService.update(owner, 7L, request);

        assertThat(response.company()).isEqualTo("Globex");
        assertThat(response.status()).isEqualTo(ApplicationStatus.INTERVIEWING);
        assertThat(application.getJobTitle()).isEqualTo("Staff Engineer");
    }

    @Test
    void updateThrowsNotFoundWhenNotOwned() {
        when(applicationRepository.findByIdAndUserId(7L, 1L)).thenReturn(Optional.empty());

        ApplicationRequest request = new ApplicationRequest(
                "Globex", "Staff Engineer", ApplicationStatus.INTERVIEWING,
                null, null, null, null, null, null);

        assertThatThrownBy(() -> applicationService.update(owner, 7L, request))
                .isInstanceOf(NotFoundException.class);
        verify(applicationRepository, never()).save(any());
    }

    @Test
    void deleteRemovesOwnedApplication() {
        Application application = sampleApplication(3L);
        when(applicationRepository.findByIdAndUserId(3L, 1L)).thenReturn(Optional.of(application));

        applicationService.delete(owner, 3L);

        verify(applicationRepository).delete(application);
    }

    @Test
    @SuppressWarnings("unchecked")
    void listBuildsSpecificationAndMapsResults() {
        Pageable pageable = PageRequest.of(0, 20);
        Page<Application> page = new PageImpl<>(List.of(sampleApplication(1L)), pageable, 1);
        when(applicationRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(page);

        PageResponse<ApplicationResponse> result =
                applicationService.list(owner, "  acme  ", ApplicationStatus.APPLIED, pageable);

        assertThat(result.content()).hasSize(1);
        assertThat(result.totalElements()).isEqualTo(1);
        assertThat(result.last()).isTrue();
        verify(applicationRepository).findAll(any(Specification.class), any(Pageable.class));
    }

    private Application sampleApplication(Long id) {
        return Application.builder()
                .id(id)
                .user(owner)
                .company("Acme")
                .jobTitle("Backend Engineer")
                .status(ApplicationStatus.APPLIED)
                .appliedDate(LocalDate.of(2026, 1, 1))
                .build();
    }
}
