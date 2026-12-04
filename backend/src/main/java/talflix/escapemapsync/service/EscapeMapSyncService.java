package talflix.escapemapsync.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import talflix.escapemapsync.domain.EscapeMapRow;
import talflix.escapemapsync.domain.EscapeMapSeed;
import talflix.escapemapsync.domain.EscapeMapValidationResult;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.repository.EscapeMapRepository;

import java.util.ArrayList;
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

    // 구글 시트에서 읽은 행을 검증한 뒤 DB에 반영한다
    @Transactional
    public void synchronizeRows(List<EscapeMapRow> rows, String sourceLabel, int sourceCount) {
        applyRows(rows, sourceLabel, sourceCount);
    }

    private void applyRows(List<EscapeMapRow> rows, String sourceLabel, int sourceCount) {
        if (rows.isEmpty()) {
            throw new IllegalStateException(
                    "탈출맵 데이터 행이 없습니다: " + sourceLabel
            );
        }

        List<EscapeMapSeed> validSeeds = new ArrayList<>();
        Set<String> unavailableCodes = new LinkedHashSet<>();
        int invalidCount = 0;

        // 모든 데이터 행 검증
        for (EscapeMapRow row : rows) {
            EscapeMapValidationResult result = validService.validate(row);

            if (result.isUnavailable() && result.unavailableCode() != null) {
                unavailableCodes.add(result.unavailableCode());
            }

            if (!result.isValid()) {
                invalidCount++;
                log.warn(
                        "{} : {} ({})",
                        row.displayCode(),
                        String.join(", ", result.errors()),
                        row.location()
                );
                continue;
            }

            validSeeds.add(result.seed());
        }

        // 중복 코드 검증
        int duplicateCount = removeDuplicateCodes(validSeeds);
        invalidCount += duplicateCount;

        // 이용불가로 전환된 맵을 DB에서 제거
        int deletedCount = deleteUnavailableMaps(unavailableCodes);

        if (validSeeds.isEmpty()) {
            throw new IllegalStateException(
                    "검증을 통과한 탈출맵 데이터 행이 없습니다: " + sourceLabel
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

        log.info(
                "탈출맵 데이터 동기화 완료. source={}, sources={}, inserted={}, updated={}, unchanged={}, deleted={}, invalid={}, total={}",
                sourceLabel,
                sourceCount,
                newEscapeMaps.size(),
                updatedCount,
                unchangedCount,
                deletedCount,
                invalidCount,
                rows.size()
        );
    }

    private int removeDuplicateCodes(List<EscapeMapSeed> seeds) {
        Map<String, List<EscapeMapSeed>> seedsByCode = seeds.stream()
                .collect(Collectors.groupingBy(
                        EscapeMapSeed::code,
                        LinkedHashMap::new,
                        Collectors.toList()
                ));

        Set<String> duplicateCodes = new LinkedHashSet<>();
        int duplicateCount = 0;

        for (Map.Entry<String, List<EscapeMapSeed>> entry : seedsByCode.entrySet()) {
            if (entry.getValue().size() < 2) {
                continue;
            }

            duplicateCodes.add(entry.getKey());
            duplicateCount += entry.getValue().size();

            String locations = entry.getValue().stream()
                    .map(EscapeMapSeed::location)
                    .collect(Collectors.joining(", "));

            log.warn("{} : code 중복 ({})", entry.getKey(), locations);
        }

        seeds.removeIf(seed -> duplicateCodes.contains(seed.code()));
        return duplicateCount;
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
