package com.jobtracker.application;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobtracker.application.dto.ApplicationRequest;
import com.jobtracker.application.dto.ApplicationResponse;
import com.jobtracker.common.dto.PageResponse;
import com.jobtracker.common.exception.GlobalExceptionHandler;
import com.jobtracker.common.exception.NotFoundException;
import com.jobtracker.security.AppUserDetails;
import com.jobtracker.user.Role;
import com.jobtracker.user.User;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.web.PageableHandlerMethodArgumentResolver;
import org.springframework.http.MediaType;
import org.springframework.http.converter.json.Jackson2ObjectMapperBuilder;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class ApplicationControllerTest {

    @Mock
    private ApplicationService applicationService;

    private MockMvc mockMvc;
    private final ObjectMapper objectMapper = Jackson2ObjectMapperBuilder.json().build();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders
                .standaloneSetup(new ApplicationController(applicationService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setCustomArgumentResolvers(
                        new AuthenticationPrincipalArgumentResolver(),
                        new PageableHandlerMethodArgumentResolver())
                .setMessageConverters(new MappingJackson2HttpMessageConverter(objectMapper))
                .build();

        User user = User.builder()
                .id(1L)
                .email("owner@example.com")
                .passwordHash("hashed")
                .fullName("Owner")
                .role(Role.USER)
                .build();
        AppUserDetails principal = new AppUserDetails(user);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        principal, null, principal.getAuthorities()));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private ApplicationResponse sampleResponse() {
        return new ApplicationResponse(
                10L, "Acme", "Backend Engineer", ApplicationStatus.APPLIED,
                "Remote", "https://acme.example/jobs/1", "LinkedIn", "20 LPA",
                LocalDate.of(2026, 1, 15), "notes", Instant.now(), Instant.now());
    }

    @Test
    void createReturns201() throws Exception {
        when(applicationService.create(any(User.class), any(ApplicationRequest.class)))
                .thenReturn(sampleResponse());

        ApplicationRequest request = new ApplicationRequest(
                "Acme", "Backend Engineer", ApplicationStatus.APPLIED,
                "Remote", "https://acme.example/jobs/1", "LinkedIn", "20 LPA",
                LocalDate.of(2026, 1, 15), "notes");

        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.company").value("Acme"))
                .andExpect(jsonPath("$.status").value("APPLIED"));
    }

    @Test
    void createReturns400WhenCompanyBlank() throws Exception {
        ApplicationRequest request = new ApplicationRequest(
                "", "Backend Engineer", ApplicationStatus.APPLIED,
                null, null, null, null, null, null);

        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.company").exists());
    }

    @Test
    void listReturnsPageResponse() throws Exception {
        PageResponse<ApplicationResponse> page = new PageResponse<>(
                List.of(sampleResponse()), 0, 20, 1, 1, true);
        when(applicationService.list(any(User.class), eq("acme"),
                eq(ApplicationStatus.APPLIED), any())).thenReturn(page);

        mockMvc.perform(get("/api/applications")
                        .param("company", "acme")
                        .param("status", "APPLIED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].company").value("Acme"))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.last").value(true));
    }

    @Test
    void getReturns404WhenMissing() throws Exception {
        when(applicationService.get(any(User.class), eq(99L)))
                .thenThrow(new NotFoundException("Application not found"));

        mockMvc.perform(get("/api/applications/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void deleteReturns204() throws Exception {
        mockMvc.perform(delete("/api/applications/10"))
                .andExpect(status().isNoContent());

        verify(applicationService).delete(any(User.class), eq(10L));
    }
}
