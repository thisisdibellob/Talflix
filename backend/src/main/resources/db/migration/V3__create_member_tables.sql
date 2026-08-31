CREATE TABLE member (
    uuid UUID PRIMARY KEY,
    email VARCHAR(320) NOT NULL UNIQUE,
    password_hash VARCHAR(100),
    provider VARCHAR(30) NOT NULL,
    grade VARCHAR(20) NOT NULL,
    name VARCHAR(30) NOT NULL,
    current_download_count INTEGER NOT NULL DEFAULT 0,
    max_download_count INTEGER NOT NULL DEFAULT 5,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    last_login_at TIMESTAMP WITH TIME ZONE,
    email_verified_at TIMESTAMP WITH TIME ZONE NOT NULL,
    subscription_expired_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE member_identity (
    id BIGSERIAL PRIMARY KEY,
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    provider VARCHAR(30) NOT NULL,
    provider_subject VARCHAR(255) NOT NULL,
    provider_email VARCHAR(320),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_member_identity_provider_subject UNIQUE (provider, provider_subject),
    CONSTRAINT uk_member_identity_member_provider UNIQUE (member_uuid, provider)
);

CREATE INDEX idx_member_identity_member_uuid ON member_identity(member_uuid);

CREATE TABLE pending_signup (
    id UUID PRIMARY KEY,
    email VARCHAR(320) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    name VARCHAR(30) NOT NULL,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_pending_signup_expires_at ON pending_signup(expires_at);

CREATE TABLE refresh_session_family (
    id VARCHAR(64) PRIMARY KEY,
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE,
    revoke_reason VARCHAR(30)
);

CREATE INDEX idx_refresh_family_member_uuid ON refresh_session_family(member_uuid);
CREATE INDEX idx_refresh_family_expires_at ON refresh_session_family(expires_at);

CREATE TABLE auth_session (
    id BIGSERIAL PRIMARY KEY,
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    family_id VARCHAR(64) NOT NULL,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_auth_session_family
        FOREIGN KEY (family_id) REFERENCES refresh_session_family(id) ON DELETE CASCADE
);

CREATE INDEX idx_auth_session_member_uuid ON auth_session(member_uuid);
CREATE INDEX idx_auth_session_expires_at ON auth_session(expires_at);
CREATE INDEX idx_auth_session_family_id ON auth_session(family_id);

CREATE TABLE refresh_session (
    id BIGSERIAL PRIMARY KEY,
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    family_id VARCHAR(64) NOT NULL,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    access_token_hash VARCHAR(64) NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    revoked_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT fk_refresh_session_family
        FOREIGN KEY (family_id) REFERENCES refresh_session_family(id) ON DELETE CASCADE
);

CREATE INDEX idx_refresh_session_member_uuid ON refresh_session(member_uuid);
CREATE INDEX idx_refresh_session_expires_at ON refresh_session(expires_at);
CREATE INDEX idx_refresh_session_family_id ON refresh_session(family_id);

CREATE TABLE password_reset_token (
    id BIGSERIAL PRIMARY KEY,
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_password_reset_token_member_uuid ON password_reset_token(member_uuid);
CREATE INDEX idx_password_reset_token_expires_at ON password_reset_token(expires_at);

CREATE TABLE member_like_maps (
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    map_code VARCHAR(6) NOT NULL
);

CREATE TABLE member_favorite_maps (
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    map_code VARCHAR(6) NOT NULL
);

CREATE TABLE member_download_maps (
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    map_code VARCHAR(6) NOT NULL
);
