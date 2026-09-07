package talflix.member.domain;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MemberDownloadLimitTest {

    @Test
    void resetsDownloadCountWhenDateChanges() {
        Member member = Member.createLocal(
                "member@example.com",
                "password-hash",
                "테스트 회원"
        );
        LocalDate firstDay = LocalDate.of(2026, 9, 7);

        for (int count = 0; count < 5; count++) {
            assertTrue(member.tryConsumeDownload(firstDay));
        }

        assertFalse(member.tryConsumeDownload(firstDay));
        assertEquals(0, member.getRemainingDownloadCount(firstDay));

        LocalDate nextDay = firstDay.plusDays(1);
        assertTrue(member.tryConsumeDownload(nextDay));
        assertEquals(1, member.getCurrentDownloadCount());
        assertEquals(4, member.getRemainingDownloadCount(nextDay));
    }
}
