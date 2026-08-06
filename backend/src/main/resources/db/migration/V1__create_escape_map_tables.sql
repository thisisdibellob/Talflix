CREATE TABLE escape_map (
                            id BIGSERIAL PRIMARY KEY,
                            code VARCHAR(6) NOT NULL UNIQUE,
                            quality VARCHAR(32) NOT NULL,
                            difficulty VARCHAR(32) NOT NULL,
                            playtime VARCHAR(32) NOT NULL,
                            title VARCHAR(255) NOT NULL,
                            release_date DATE,
                            players INTEGER NOT NULL,
                            creator VARCHAR(255) NOT NULL,
                            language VARCHAR(32) NOT NULL,
                            licence VARCHAR(32) NOT NULL DEFAULT 'BLANK',
                            source_url VARCHAR(1000),

                            like_count INTEGER NOT NULL DEFAULT 0,
                            favorite_count INTEGER NOT NULL DEFAULT 0,
                            download_count INTEGER NOT NULL DEFAULT 0,

                            map_file_key VARCHAR(500) UNIQUE
);

CREATE TABLE escape_map_genres (
                                   escape_map_id BIGINT NOT NULL,
                                   genre_order INTEGER NOT NULL,
                                   genre VARCHAR(32) NOT NULL,

                                   PRIMARY KEY (escape_map_id, genre_order),

                                   CONSTRAINT fk_escape_map_genres_escape_map
                                       FOREIGN KEY (escape_map_id)
                                           REFERENCES escape_map(id)
                                           ON DELETE CASCADE
);

CREATE INDEX idx_escape_map_title
    ON escape_map(title);

CREATE INDEX idx_escape_map_creator
    ON escape_map(creator);

CREATE INDEX idx_escape_map_release_date
    ON escape_map(release_date DESC);

CREATE INDEX idx_escape_map_genres_genre
    ON escape_map_genres(genre);