package talflix.escapemapsync.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import talflix.escapemapsync.domain.EscapeMapRow;
import talflix.escapemapsync.domain.EscapeMapSeed;
import talflix.escapemapsync.domain.EscapeMapSyncFailedException;
import talflix.escapemapsync.domain.EscapeMapSyncIssue;
import talflix.escapemapsync.domain.EscapeMapSyncResult;
import talflix.escapemapsync.domain.EscapeMapValidationResult;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.repository.EscapeMapRepository;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class EscapeMapSyncService {

    private final EscapeMapRepository repository;
    private final EscapeValidService validService;

    // 구글 시트에서 읽은 행을 검증한 뒤 DB에 반영하고, 건수와 반영하지 않은 행을 돌려준다
    @Transactional
    public EscapeMapSyncResult synchronizeRows(List<EscapeMapRow> rows, String sourceLabel, int sourceCount) {
        if (rows.isEmpty()) {
            throw new EscapeMapSyncFailedException(
                    "탈출맵 데이터 행이 없습니다: " + sourceLabel,
                    List.of()
            );
        }

        List<EscapeMapSeed> validSeeds = new ArrayList<>();
        List<EscapeMapSyncIssue> issues = new ArrayList<>();
        Set<String> unavailableCodes = new LinkedHashSet<>();
        int unavailableCount = 0;
        int invalidCount = 0;

        // 모든 데이터 행 검증
        for (EscapeMapRow row : rows) {
            EscapeMapValidationResult result = validService.validate(row);

            if (result.isValid()) {
                validSeeds.add(result.seed());
                continue;
            }

            String reason = String.join(", ", result.errors());

            if (result.isUnavailable()) {
                unavailableCount++;
                // 코드가 비어 있는 이용불가 행은 지울 대상이 없다
                if (result.unavailableCode() != null) {
                    unavailableCodes.add(result.unavailableCode());
                }
                issues.add(EscapeMapSyncIssue.of(row, EscapeMapSyncIssue.Type.UNAVAILABLE, reason));
            } else {
                invalidCount++;
                issues.add(EscapeMapSyncIssue.of(row, EscapeMapSyncIssue.Type.INVALID, reason));
            }

            log.warn("{} : {} ({})", row.displayCode(), reason, row.location());
        }

        // 중복 코드 검증
        int duplicateCount = removeDuplicateCodes(validSeeds, issues);

        // 문제 행을 시트 순서대로 정렬한다(중복 행은 검증 뒤에 모아서 추가되므로)
        sortBySheetPosition(issues, rows);

        // 이용불가로 전환된 맵을 DB에서 제거
        int deletedCount = deleteUnavailableMaps(unavailableCodes);

        if (validSeeds.isEmpty()) {
            throw new EscapeMapSyncFailedException(
                    "검증을 통과한 탈출맵 데이터 행이 없습니다: " + sourceLabel,
                    issues
            );
        }

        Set<String> requestedCodes = validSeeds.stream()
                .map(EscapeMapSeed::code)
                .collect(Collectors.toSet());

        Map<String, EscapeMap> existingByCode = repository.findAllByCodeIn(requestedCodes)
                .stream()
                .collect(Collectors.toMap(EscapeMap::getCode, Function.identity()));

        List<EscapeMap> newEscapeMaps = new ArrayList<>();
        int updatedCount = 0;
        int unchangedCount = 0;

        for (EscapeMapSeed seed : validSeeds) {
            EscapeMap existing = existingByCode.get(seed.code());

            // 추가한 데이터가 DB에 존재하지 않는 맵이라면
            if (existing == null) {
                newEscapeMaps.add(seed.toEntity());
                continue;
            }

            // 추가한 데이터가 DB의 맵 데이터와 다르면
            if (seed.applyTo(existing)) {
                updatedCount++;
            } else {
                unchangedCount++;
            }
        }

        repository.saveAll(newEscapeMaps);
        repository.flush();

        EscapeMapSyncResult result = new EscapeMapSyncResult(
                rows.size(),
                newEscapeMaps.size(),
                updatedCount,
                unchangedCount,
                deletedCount,
                unavailableCount,
                invalidCount,
                duplicateCount,
                issues
        );

        log.info(
                "탈출맵 데이터 동기화 완료. source={}, sources={}, total={}, inserted={}, updated={}, unchanged={}, deleted={}, unavailable={}, invalid={}, duplicate={}",
                sourceLabel,
                sourceCount,
                result.total(),
                result.inserted(),
                result.updated(),
                result.unchanged(),
                result.deleted(),
                result.unavailable(),
                result.invalid(),
                result.duplicate()
        );

        return result;
    }

    // 같은 코드가 여러 행에 있으면 어느 쪽이 맞는지 알 수 없으므로 해당 행을 모두 반영하지 않는다
    private int removeDuplicateCodes(List<EscapeMapSeed> seeds, List<EscapeMapSyncIssue> issues) {
        Map<String, List<EscapeMapSeed>> seedsByCode = seeds.stream()
                .collect(Collectors.groupingBy(
                        EscapeMapSeed::code,
                        LinkedHashMap::new,
                        Collectors.toList()
                ));

        Set<String> duplicateCodes = new LinkedHashSet<>();
        int duplicateCount = 0;

        for (Map.Entry<String, List<EscapeMapSeed>> entry : seedsByCode.entrySet()) {
            List<EscapeMapSeed> duplicates = entry.getValue();

            if (duplicates.size() < 2) {
                continue;
            }

            duplicateCodes.add(entry.getKey());
            duplicateCount += duplicates.size();

            String locations = duplicates.stream()
                    .map(EscapeMapSeed::location)
                    .collect(Collectors.joining(", "));

            log.warn("{} : code 중복 ({})", entry.getKey(), locations);

            for (EscapeMapSeed seed : duplicates) {
                // 각 행에는 자기 자신을 뺀 나머지 위치를 알려준다
                String others = duplicates.stream()
                        .filter(other -> other != seed)
                        .map(EscapeMapSeed::location)
                        .collect(Collectors.joining(", "));
                issues.add(EscapeMapSyncIssue.of(
                        seed,
                        EscapeMapSyncIssue.Type.DUPLICATE,
                        "같은 코드가 다른 행에도 있음: " + others
                ));
            }
        }

        seeds.removeIf(seed -> duplicateCodes.contains(seed.code()));
        return duplicateCount;
    }

    private void sortBySheetPosition(List<EscapeMapSyncIssue> issues, List<EscapeMapRow> rows) {
        Map<String, Integer> positions = new HashMap<>();

        for (int i = 0; i < rows.size(); i++) {
            positions.putIfAbsent(positionKey(rows.get(i).tab(), rows.get(i).rowNumber()), i);
        }

        issues.sort(Comparator.comparingInt(
                issue -> positions.getOrDefault(positionKey(issue.tab(), issue.rowNumber()), Integer.MAX_VALUE)
        ));
    }

    private String positionKey(String tab, long rowNumber) {
        return tab + "\u0000" + rowNumber;
    }

    private int deleteUnavailableMaps(Set<String> unavailableCodes) {
        if (unavailableCodes.isEmpty()) {
            return 0;
        }

        List<EscapeMap> toDelete = repository.findAllByCodeIn(unavailableCodes);

        if (toDelete.isEmpty()) {
            return 0;
        }

        repository.deleteAll(toDelete);

        for (EscapeMap escapeMap : toDelete) {
            log.warn("{} : 이용불가로 전환되어 DB에서 삭제됨", escapeMap.getCode());
        }

        return toDelete.size();
    }
}
