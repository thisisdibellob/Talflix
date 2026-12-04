package talflix.escapemapsync.sheet;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import talflix.escapemapsync.domain.EscapeMapRow;
import talflix.escapemapsync.domain.EscapeMapSyncResult;
import talflix.escapemapsync.service.EscapeMapSyncService;
import talflix.escapemapsync.service.EscapeMapRowMapper;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * 구글 시트의 데이터 탭을 모두 읽어 검증한 뒤 DB에 반영한다.
 */
@Slf4j
@Service
@ConditionalOnProperty(name = "talflix.escape-map.sheet.enabled", havingValue = "true")
public class EscapeMapSheetSyncService {

    private final GoogleSheetClient sheetClient;
    private final EscapeMapSyncService syncService;
    private final String spreadsheetId;
    private final String settingsTab;
    private final String versionCell;
    private final Set<String> excludedTabs;

    public EscapeMapSheetSyncService(
            GoogleSheetClient sheetClient,
            EscapeMapSyncService syncService,
            @Value("${talflix.escape-map.sheet.spreadsheet-id}") String spreadsheetId,
            @Value("${talflix.escape-map.sheet.settings-tab:설정}") String settingsTab,
            @Value("${talflix.escape-map.sheet.version-cell:B1}") String versionCell,
            @Value("${talflix.escape-map.sheet.excluded-tabs:포맷-맵 데이터}") List<String> excludedTabs,
            @Value("${talflix.escape-map.sheet.result-tab:반영결과}") String resultTab,
            @Value("${talflix.escape-map.sheet.issue-tab:반영오류}") String issueTab
    ) {
        if (spreadsheetId == null || spreadsheetId.isBlank()) {
            throw new IllegalStateException("ESCAPE_MAP_SHEET_ID(구글 시트 ID)가 설정되지 않았습니다.");
        }

        this.sheetClient = sheetClient;
        this.syncService = syncService;
        this.spreadsheetId = spreadsheetId.trim();
        this.settingsTab = settingsTab;
        this.versionCell = versionCell;

        // 설정 탭, 포맷 템플릿 탭, 반영 결과 탭은 맵 데이터가 아니므로 읽지 않는다
        Set<String> excluded = new LinkedHashSet<>();
        excluded.add(settingsTab);
        excluded.add(resultTab);
        excluded.add(issueTab);
        excludedTabs.stream().map(String::trim).filter(tab -> !tab.isEmpty()).forEach(excluded::add);
        this.excludedTabs = Set.copyOf(excluded);
    }

    // '설정' 탭의 반영버전 셀 값을 읽는다. 비어 있으면 null
    public String readVersion() {
        List<List<List<String>>> result = sheetClient.batchGetValues(
                spreadsheetId,
                List.of(quoteTab(settingsTab) + "!" + versionCell)
        );

        List<List<String>> cells = result.get(0);

        if (cells.isEmpty() || cells.get(0).isEmpty()) {
            return null;
        }

        String version = cells.get(0).get(0);
        return version == null || version.isBlank() ? null : version.trim();
    }

    public EscapeMapSyncResult synchronize() {
        List<String> dataTabs = sheetClient.getSheetTitles(spreadsheetId).stream()
                .filter(title -> !excludedTabs.contains(title.trim()))
                .toList();

        if (dataTabs.isEmpty()) {
            throw new IllegalStateException("구글 시트에 맵 데이터 탭이 없습니다.");
        }

        List<List<List<String>>> tabValues = sheetClient.batchGetValues(
                spreadsheetId,
                dataTabs.stream().map(EscapeMapSheetSyncService::quoteTab).toList()
        );

        List<EscapeMapRow> rows = new ArrayList<>();
        int readTabCount = 0;

        for (int i = 0; i < dataTabs.size(); i++) {
            String tab = dataTabs.get(i);
            List<List<String>> values = tabValues.get(i);

            // 헤더 행까지 비어 있는 탭은 아직 작성 전인 탭으로 보고 건너뛴다
            if (values.isEmpty() || EscapeMapRowMapper.isBlankRow(values.get(0))) {
                log.info("구글 시트 '{}' 탭이 비어 있어 건너뜁니다.", tab);
                continue;
            }

            EscapeMapRowMapper.Headers headers = EscapeMapRowMapper.resolveHeaders(
                    tab + " 탭",
                    EscapeMapRowMapper.indexHeaders(values.get(0))
            );

            for (int rowIndex = 1; rowIndex < values.size(); rowIndex++) {
                List<String> rowValues = values.get(rowIndex);

                if (EscapeMapRowMapper.isBlankRow(rowValues)) {
                    continue;
                }

                // 시트 화면의 행 번호와 맞추기 위해 1부터 센다(헤더가 1행)
                rows.add(EscapeMapRowMapper.toRow(tab, rowIndex + 1, rowValues, headers));
            }

            readTabCount++;
        }

        return syncService.synchronizeRows(rows, "구글 시트", readTabCount);
    }

    // 탭 이름을 A1 표기법의 시트 이름으로 감싼다. 작은따옴표는 두 번 써서 이스케이프한다
    static String quoteTab(String tab) {
        return "'" + tab.replace("'", "''") + "'";
    }
}
