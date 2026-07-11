CREATE TABLE applications (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    company      VARCHAR(255) NOT NULL,
    job_title    VARCHAR(255) NOT NULL,
    status       VARCHAR(32)  NOT NULL DEFAULT 'SAVED',
    location     VARCHAR(255),
    job_url      VARCHAR(2048),
    source       VARCHAR(255),
    salary       VARCHAR(255),
    applied_date DATE,
    notes        TEXT,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_applications_user_id ON applications (user_id);
CREATE INDEX idx_applications_company ON applications (LOWER(company));
