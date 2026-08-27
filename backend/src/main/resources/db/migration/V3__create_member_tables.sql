CREATE TABLE member (
    uuid UUID PRIMARY KEY,
    email VARCHAR(320) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    provider VARCHAR(30) NOT NULL,
    grade VARCHAR(20) NOT NULL,
    name VARCHAR(30) NOT NULL,
    current_download_count INTEGER NOT NULL DEFAULT 0,
    max_download_count INTEGER NOT NULL DEFAULT 5,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    last_login_at TIMESTAMP WITH TIME ZONE,
    subscription_expired_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE auth_session (
    id BIGSERIAL PRIMARY KEY,
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_auth_session_member_uuid ON auth_session(member_uuid);
CREATE INDEX idx_auth_session_expires_at ON auth_session(expires_at);

CREATE TABLE refresh_session (
    id BIGSERIAL PRIMARY KEY,
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    access_token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_refresh_session_member_uuid ON refresh_session(member_uuid);
CREATE INDEX idx_refresh_session_expires_at ON refresh_session(expires_at);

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
