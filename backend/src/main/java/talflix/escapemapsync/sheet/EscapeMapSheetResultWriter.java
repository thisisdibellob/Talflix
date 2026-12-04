package talflix.escapemapsync.sheet;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import talflix.escapemapsync.domain.EscapeMapSyncIssue;
import talflix.escapemapsync.domain.EscapeMapSyncResult;

import java.time.Clock;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

/**
 * 반영 결과를 운영자가 시트에서 바로 볼 수 있도록 '반영결과'·'반영오류' 탭에 기록한다.
 * 기록에 실패해도 이미 끝난 DB 반영에는 영향을 주지 않고 로그만 남긴다.
 */
@Slf4j
@Component
@ConditionalOnProperty(name = "talflix.escape-map.sheet.enabled", havingValue = "true")
public class EscapeMapSheetResultWriter {

    static final List<Object> RESULT_HEADER = List.of(
            "반영시각", "버전", "상태", "전체", "추가", "수정", "변경없음",
            "삭제(이용불가)", "이용불가 제외", "오류", "중복", "실패 사유"
    );
    static final List<Object> ISSUE_HEADER = List.of("반영시각", "버전", "탭", "행", "코드", "구분", "사유");

    // 한 번에 너무 많은 행을 쓰지 않도록 상한을 둔다. 넘으면 마지막 줄에 생략 건수를 적는다
    static final int MAX_ISSUE_ROWS = 2000;

    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    private static final ZoneId ZONE = ZoneId.of("Asia/Seoul");

    private final GoogleSheetClient sheetClient;
    private final String spreadsheetId;
    private final String resultTab;
    private final String issueTab;
    private final Clock clock;

    // 생성자가 두 개(운영용, 테스트용 시계 주입)라서 Spring이 쓸 생성자를 명시해야 한다
    @Autowired
    public EscapeMapSheetResultWriter(
            GoogleSheetClient sheetClient,
            @Value("${talflix.escape-map.sheet.spreadsheet-id}") String spreadsheetId,
            @Value("${talflix.escape-map.sheet.result-tab:반영결과}") String resultTab,
            @Value("${talflix.escape-map.sheet.issue-tab:반영오류}") String issueTab
    ) {
        this(sheetClient, spreadsheetId, resultTab, issueTab, Clock.system(ZONE));
    }

    EscapeMapSheetResultWriter(
            GoogleSheetClient sheetClient,
            String spreadsheetId,
            String resultTab,
            String issueTab,
            Clock clock
    ) {
        this.sheetClient = sheetClient;
        this.spreadsheetId = spreadsheetId.trim();
        this.resultTab = resultTab;
        this.issueTab = issueTab;
        this.clock = clock;
    }

    public void writeSuccess(String version, EscapeMapSyncResult result) {
        String now = now();

        write(version, List.of(
                now, version, "성공",
                result.total(), result.inserted(), result.updated(), result.unchanged(),
                result.deleted(), result.unavailable(), result.invalid(), result.duplicate(),
                ""
        ), now, result.issues());
    }

    // 시트 내용 문제로 반영 전체가 취소된 경우. DB는 바뀌지 않았다
    public void writeFailure(String version, String reason, List<EscapeMapSyncIssue> issues) {
        String now = now();

        write(version, statusOnlyRow(now, version, "실패", reason), now, issues);
    }

    // 네트워크·DB 오류처럼 일시적인 문제. 같은 버전으로 다음 주기에 다시 시도한다.
    // 이전 반영의 오류 목록은 그대로 두고 결과 탭에만 남긴다
    public void writeRetrying(String version, String reason) {
        String now = now();

        try {
            ensureTabs();
            sheetClient.appendValues(spreadsheetId, quote(resultTab) + "!A1", List.of(
                    statusOnlyRow(now, version, "재시도 대기", reason)
            ));
        } catch (Exception exception) {
            log.warn("구글 시트 반영 결과 기록에 실패했습니다. version={}", version, exception);
        }
    }

    // 결과 탭과 오류 탭은 맵 데이터가 아니므로 데이터 탭 목록에서 빼야 한다
    public List<String> tabNames() {
        return List.of(resultTab, issueTab);
    }

    private void write(String version, List<Object> resultRow, String now, List<EscapeMapSyncIssue> issues) {
        try {
            ensureTabs();
            sheetClient.appendValues(spreadsheetId, quote(resultTab) + "!A1", List.of(resultRow));
            writeIssues(version, now, issues);
            log.info("구글 시트에 반영 결과를 기록했습니다. version={}, issues={}", version, issues.size());
        } catch (Exception exception) {
            log.warn("구글 시트 반영 결과 기록에 실패했습니다. 반영 자체는 영향이 없습니다. version={}", version, exception);
        }
    }

    // 오류 탭은 가장 최근 반영의 문제 행만 보여주도록 매번 지우고 새로 쓴다
    private void writeIssues(String version, String now, List<EscapeMapSyncIssue> issues) {
        List<List<Object>> rows = new ArrayList<>();
        rows.add(ISSUE_HEADER);

        if (issues.isEmpty()) {
            rows.add(List.of(now, version, "", "", "", "", "반영하지 않은 행이 없습니다."));
        }

        for (EscapeMapSyncIssue issue : issues.subList(0, Math.min(issues.size(), MAX_ISSUE_ROWS))) {
            rows.add(List.of(
                    now, version, issue.tab(), issue.rowNumber(), issue.code(), issue.type().label(), issue.reason()
            ));
        }

        if (issues.size() > MAX_ISSUE_ROWS) {
            rows.add(List.of(
                    now, version, "", "", "", "",
                    "외 " + (issues.size() - MAX_ISSUE_ROWS) + "건 생략. 서버 로그에서 확인하세요."
            ));
        }

        sheetClient.clearValues(spreadsheetId, quote(issueTab));
        sheetClient.updateValues(spreadsheetId, quote(issueTab) + "!A1", rows);
    }

    // 결과 탭이 없으면 만들고 헤더를 적는다. 운영자가 탭을 지워도 다음 반영 때 다시 생긴다
    private void ensureTabs() {
        List<String> titles = sheetClient.getSheetTitles(spreadsheetId);
        List<String> missing = tabNames().stream().filter(tab -> !titles.contains(tab)).toList();

        if (missing.isEmpty()) {
            return;
        }

        sheetClient.addSheets(spreadsheetId, missing);

        if (missing.contains(resultTab)) {
            sheetClient.updateValues(spreadsheetId, quote(resultTab) + "!A1", List.of(RESULT_HEADER));
        }
    }

    private List<Object> statusOnlyRow(String now, String version, String status, String reason) {
        return List.of(now, version, status, "", "", "", "", "", "", "", "", reason == null ? "" : reason);
    }

    private String now() {
        return ZonedDateTime.now(clock).withZoneSameInstant(ZONE).format(TIME_FORMAT);
    }

    private static String quote(String tab) {
        return EscapeMapSheetSyncService.quoteTab(tab);
    }
}
