package com.jobtracker.application;

import com.jobtracker.application.dto.ApplicationRequest;
import com.jobtracker.application.dto.ApplicationResponse;
import com.jobtracker.common.dto.PageResponse;
import com.jobtracker.common.exception.NotFoundException;
import com.jobtracker.user.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ApplicationService {

    private final ApplicationRepository applicationRepository;

    public ApplicationService(ApplicationRepository applicationRepository) {
        this.applicationRepository = applicationRepository;
    }

    @Transactional
    public ApplicationResponse create(User owner, ApplicationRequest request) {
        Application application = Application.builder()
                .user(owner)
                .company(request.company().trim())
                .jobTitle(request.jobTitle().trim())
                .status(request.status())
                .location(trimToNull(request.location()))
                .jobUrl(trimToNull(request.jobUrl()))
                .source(trimToNull(request.source()))
                .salary(trimToNull(request.salary()))
                .appliedDate(request.appliedDate())
                .notes(trimToNull(request.notes()))
                .build();

        return ApplicationResponse.from(applicationRepository.save(application));
    }

    @Transactional(readOnly = true)
    public ApplicationResponse get(User owner, Long id) {
        return ApplicationResponse.from(requireOwned(owner, id));
    }

    @Transactional(readOnly = true)
    public PageResponse<ApplicationResponse> list(User owner,
                                                  String company,
                                                  ApplicationStatus status,
                                                  Pageable pageable) {
        Specification<Application> spec =
                Specification.where(ApplicationSpecifications.ownedBy(owner.getId()));

        String companyFilter = trimToNull(company);
        if (companyFilter != null) {
            spec = spec.and(ApplicationSpecifications.companyContains(companyFilter));
        }
        if (status != null) {
            spec = spec.and(ApplicationSpecifications.hasStatus(status));
        }

        Page<Application> page = applicationRepository.findAll(spec, pageable);
        return PageResponse.from(page, ApplicationResponse::from);
    }

    @Transactional
    public ApplicationResponse update(User owner, Long id, ApplicationRequest request) {
        Application application = requireOwned(owner, id);
        application.setCompany(request.company().trim());
        application.setJobTitle(request.jobTitle().trim());
        application.setStatus(request.status());
        application.setLocation(trimToNull(request.location()));
        application.setJobUrl(trimToNull(request.jobUrl()));
        application.setSource(trimToNull(request.source()));
        application.setSalary(trimToNull(request.salary()));
        application.setAppliedDate(request.appliedDate());
        application.setNotes(trimToNull(request.notes()));

        return ApplicationResponse.from(applicationRepository.save(application));
    }

    @Transactional
    public void delete(User owner, Long id) {
        Application application = requireOwned(owner, id);
        applicationRepository.delete(application);
    }

    private Application requireOwned(User owner, Long id) {
        return applicationRepository.findByIdAndUserId(id, owner.getId())
                .orElseThrow(() -> new NotFoundException("Application not found"));
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
