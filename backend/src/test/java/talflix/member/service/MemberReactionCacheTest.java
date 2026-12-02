package talflix.member.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import talflix.member.dto.MemberReactions;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MemberReactionCacheTest {

    @Mock
    StringRedisTemplate redisTemplate;
    @Mock
    ValueOperations<String, String> valueOperations;
    @Mock
    MemberReactionReader reader;

    final ObjectMapper objectMapper = JsonMapper.builder().findAndAddModules().build();
    final UUID memberId = UUID.randomUUID();
    final String key = "member:reaction:v1:" + memberId;
    MemberReactionCache cache;

    @BeforeEach
    void setUp() {
        cache = new MemberReactionCache(redisTemplate, objectMapper, reader);
        lenient().when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    }

    @Test
    void hitDoesNotReadDatabase() {
        MemberReactions reactions = new MemberReactions(Set.of("990301"), Set.of("990302"));
        when(valueOperations.get(key)).thenReturn(objectMapper.writeValueAsString(reactions));

        assertThat(cache.get(memberId)).isEqualTo(reactions);

        verify(reader, never()).read(any());
    }

    @Test
    void missReadsDatabaseAndCachesEvenWhenEmpty() {
        MemberReactions empty = new MemberReactions(Set.of(), Set.of());
        when(reader.read(memberId)).thenReturn(empty);

        assertThat(cache.get(memberId)).isEqualTo(empty);

        verify(valueOperations).set(
                eq(key), eq(objectMapper.writeValueAsString(empty)), eq(Duration.ofDays(30)));
    }

    @Test
    void usesDatabaseWhenRedisIsDownOrValueIsBroken() {
        MemberReactions reactions = new MemberReactions(Set.of("990301"), Set.of());
        when(reader.read(memberId)).thenReturn(reactions);
        when(valueOperations.get(key))
                .thenThrow(new DataAccessResourceFailureException("down"))
                .thenReturn("{broken");

        assertThat(cache.get(memberId)).isEqualTo(reactions);
        assertThat(cache.get(memberId)).isEqualTo(reactions);
    }

    @Test
    void evictsStaleValueWhenWriteFails() {
        when(reader.read(memberId)).thenReturn(new MemberReactions(Set.of(), Set.of()));
        doThrow(new DataAccessResourceFailureException("down"))
                .when(valueOperations).set(anyString(), anyString(), any(Duration.class));

        cache.refresh(memberId);

        verify(redisTemplate).delete(key);
    }

    @Test
    void evictsStaleValueWhenDatabaseReadFails() {
        when(reader.read(memberId)).thenThrow(new IllegalStateException("DB 장애"));

        assertThatThrownBy(() -> cache.refresh(memberId)).isInstanceOf(IllegalStateException.class);

        verify(redisTemplate).delete(key);
    }
}
