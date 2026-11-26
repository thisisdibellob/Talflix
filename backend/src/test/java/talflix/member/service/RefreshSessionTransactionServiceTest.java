package talflix.member.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import talflix.member.domain.Member;
import talflix.member.domain.RefreshFamilyStatus;
import talflix.member.domain.RefreshSession;
import talflix.member.domain.RefreshSessionFamily;
import talflix.member.domain.RefreshTokenStatus;
import talflix.member.exception.AuthSessionCacheUnavailableException;
import talflix.member.repository.AuthSessionRepository;
import talflix.member.repository.RefreshSessionFamilyRepository;
import talflix.member.repository.RefreshSessionRepository;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RefreshSessionTransactionServiceTest {

    @Mock
    RefreshSessionRepository refreshSessionRepository;

    @Mock
    RefreshSessionFamilyRepository familyRepository;

    @Mock
    AuthSessionRepository authSessionRepository;

    @Mock
    AuthSessionCache authSessionCache;

    RefreshSessionTransactionService transactionService;

    Member member;
    RefreshSessionFamily family;
    RefreshSession session;

    @Mock
    LoginMethodResolver loginMethodResolver;

    @BeforeEach
    void setUp() {
        transactionService = new RefreshSessionTransactionService(
                refreshSessionRepository,
                familyRepository,
                authSessionRepository,
                authSessionCache,
                loginMethodResolver
        );
        member = Member.createLocal("member@example.com", "hash", "회원");
        family = RefreshSessionFamily.create(member, Instant.now().plus(Duration.ofDays(30)));
        session = RefreshSession.create(
                member,
                family,
                "refresh-hash",
                "access-hash",
                Instant.now().plus(Duration.ofDays(30))
        );
        when(refreshSessionRepository.findFamilyIdByTokenHash("refresh-hash"))
                .thenReturn(Optional.of(family.getId()));
        when(familyRepository.findByIdForUpdate(family.getId())).thenReturn(Optional.of(family));
        lenient().when(refreshSessionRepository.findByTokenHashAndFamilyId("refresh-hash", family.getId()))
                .thenReturn(Optional.of(session));
    }

    @Test
    void rotatesActiveTokenAndKeepsUsedHistory() {
        RefreshOutcome outcome = transactionService.rotate("refresh-hash");

        assertInstanceOf(RefreshOutcome.Success.class, outcome);
        assertEquals(RefreshTokenStatus.USED, session.getStatus());
        verify(authSessionCache).evictRequired("access-hash");
        verify(authSessionRepository).deleteByTokenHash("access-hash");
        verify(authSessionRepository).save(any());
        verify(refreshSessionRepository).save(any());
    }

    @Test
    void usedTokenRevokesEntireFamily() {
        session.markUsed(Instant.now());
        when(authSessionRepository.findTokenHashesByFamilyId(family.getId()))
                .thenReturn(List.of("current-access-hash"));
        when(refreshSessionRepository.findAllByFamilyId(family.getId()))
                .thenReturn(List.of(session));

        RefreshOutcome outcome = transactionService.rotate("refresh-hash");

        assertInstanceOf(RefreshOutcome.ReuseDetected.class, outcome);
        assertEquals(RefreshFamilyStatus.REVOKED, family.getStatus());
        assertEquals(RefreshTokenStatus.REVOKED, session.getStatus());
        verify(authSessionCache).evictAllRequired(List.of("current-access-hash"));
        verify(authSessionRepository).deleteAllByFamilyId(family.getId());
    }

    @Test
    void cacheFailureStopsRotationBeforeDatabaseDeletion() {
        doThrow(new AuthSessionCacheUnavailableException(new RuntimeException("Valkey unavailable")))
                .when(authSessionCache).evictRequired("access-hash");

        assertThrows(
                AuthSessionCacheUnavailableException.class,
                () -> transactionService.rotate("refresh-hash")
        );

        assertEquals(RefreshTokenStatus.ACTIVE, session.getStatus());
        verify(authSessionRepository, never()).deleteByTokenHash(anyString());
        verify(refreshSessionRepository, never()).save(any());
    }

    @Test
    void cacheFailureStopsFamilyRevocationBeforeDatabaseDeletion() {
        when(authSessionRepository.findTokenHashesByFamilyId(family.getId()))
                .thenReturn(List.of("current-access-hash"));
        doThrow(new AuthSessionCacheUnavailableException(new RuntimeException("Valkey unavailable")))
                .when(authSessionCache).evictAllRequired(List.of("current-access-hash"));

        assertThrows(
                AuthSessionCacheUnavailableException.class,
                () -> transactionService.logout("refresh-hash")
        );

        assertEquals(RefreshFamilyStatus.ACTIVE, family.getStatus());
        verify(authSessionRepository, never()).deleteAllByFamilyId(anyString());
    }
}
