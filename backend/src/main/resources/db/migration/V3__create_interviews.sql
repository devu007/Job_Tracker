CREATE TABLE interviews (
    id               BIGSERIAL    PRIMARY KEY,
    application_id   BIGINT       NOT NULL REFERENCES applications (id) ON DELETE CASCADE,
    round_number     INTEGER      NOT NULL DEFAULT 1,
    interview_type   VARCHAR(32)  NOT NULL,
    status           VARCHAR(32)  NOT NULL DEFAULT 'SCHEDULED',
    scheduled_at     TIMESTAMPTZ,
    duration_minutes INTEGER,
    mode             VARCHAR(32),
    location         VARCHAR(255),
    meeting_link     VARCHAR(2048),
    interviewer      VARCHAR(255),
    feedback         TEXT,
    notes            TEXT,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_interviews_application_id ON interviews (application_id);
CREATE INDEX idx_interviews_scheduled_at   ON interviews (scheduled_at);
