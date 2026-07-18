package com.jobtracker.interview;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobtracker.common.exception.GlobalExceptionHandler;
import com.jobtracker.common.exception.NotFoundException;
import com.jobtracker.interview.dto.InterviewRequest;
import com.jobtracker.interview.dto.InterviewResponse;
import com.jobtracker.security.AppUserDetails;
import com.jobtracker.user.Role;
import com.jobtracker.user.User;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.http.converter.json.Jackson2ObjectMapperBuilder;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class InterviewControllerTest {

    @Mock
    private InterviewService interviewService;

    private MockMvc mockMvc;
    private final ObjectMapper objectMapper = Jackson2ObjectMapperBuilder.json().build();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders
                .standaloneSetup(new InterviewController(interviewService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setCustomArgumentResolvers(new AuthenticationPrincipalArgumentResolver())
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

    private InterviewResponse sampleResponse() {
        return new InterviewResponse(
                100L, 10L, 1, InterviewType.TECHNICAL, InterviewStatus.SCHEDULED,
                Instant.parse("2026-08-01T10:00:00Z"), 60, InterviewMode.REMOTE,
                null, "https://meet.example.com/abc", "Jane Doe",
                null, "prep DSA", Instant.now(), Instant.now());
    }

    @Test
    void createReturns201() throws Exception {
        when(interviewService.create(any(User.class), eq(10L), any(InterviewRequest.class)))
                .thenReturn(sampleResponse());

        InterviewRequest request = new InterviewRequest(
                1, InterviewType.TECHNICAL, InterviewStatus.SCHEDULED,
                Instant.parse("2026-08-01T10:00:00Z"), 60,
                InterviewMode.REMOTE, null, "https://meet.example.com/abc",
                "Jane Doe", null, "prep DSA");

        mockMvc.perform(post("/api/applications/10/interviews")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(100))
                .andExpect(jsonPath("$.applicationId").value(10))
                .andExpect(jsonPath("$.interviewType").value("TECHNICAL"))
                .andExpect(jsonPath("$.roundNumber").value(1));
    }

    @Test
    void createReturns400WhenRoundNumberMissing() throws Exception {
        InterviewRequest request = new InterviewRequest(
                null, InterviewType.TECHNICAL, InterviewStatus.SCHEDULED,
                null, null, null, null, null, null, null, null);

        mockMvc.perform(post("/api/applications/10/interviews")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.roundNumber").exists());
    }

    @Test
    void listReturnsInterviews() throws Exception {
        when(interviewService.list(any(User.class), eq(10L)))
                .thenReturn(List.of(sampleResponse()));

        mockMvc.perform(get("/api/applications/10/interviews"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(100))
                .andExpect(jsonPath("$[0].interviewType").value("TECHNICAL"));
    }

    @Test
    void getReturns404WhenMissing() throws Exception {
        when(interviewService.get(any(User.class), eq(10L), eq(99L)))
                .thenThrow(new NotFoundException("Interview not found"));

        mockMvc.perform(get("/api/applications/10/interviews/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void updateReturnsUpdatedInterview() throws Exception {
        InterviewResponse updated = new InterviewResponse(
                100L, 10L, 2, InterviewType.SYSTEM_DESIGN, InterviewStatus.COMPLETED,
                Instant.parse("2026-08-05T14:00:00Z"), 90, InterviewMode.ONSITE,
                "NYC Office", null, "John Smith",
                "Strong", "went well", Instant.now(), Instant.now());
        when(interviewService.update(any(User.class), eq(10L), eq(100L), any(InterviewRequest.class)))
                .thenReturn(updated);

        InterviewRequest request = new InterviewRequest(
                2, InterviewType.SYSTEM_DESIGN, InterviewStatus.COMPLETED,
                Instant.parse("2026-08-05T14:00:00Z"), 90,
                InterviewMode.ONSITE, "NYC Office", null,
                "John Smith", "Strong", "went well");

        mockMvc.perform(put("/api/applications/10/interviews/100")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roundNumber").value(2))
                .andExpect(jsonPath("$.status").value("COMPLETED"));
    }

    @Test
    void deleteReturns204() throws Exception {
        mockMvc.perform(delete("/api/applications/10/interviews/100"))
                .andExpect(status().isNoContent());

        verify(interviewService).delete(any(User.class), eq(10L), eq(100L));
    }
}
