package talflix.csvupload.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import talflix.csvupload.domain.EscapeMapCsvRow;
import talflix.csvupload.domain.EscapeMapSeed;
import talflix.csvupload.domain.EscapeMapValidationResult;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.repository.EscapeMapRepository;

import java.io.BufferedReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Slf4j
@Service
@RequiredArgsConstructor
public class EscapeMapCsvSyncService {

    private static final Map<String, List<String>> HEADER_ALIASES = Map.ofEntries(
            Map.entry("code", List.of("code", "코드")),
            Map.entry("quality", List.of("quality", "퀄리티")),
            Map.entry("difficulty", List.of("difficulty", "난이도")),
            Map.entry("playtime", List.of("playtime", "플레이타임")),
            Map.entry("title", List.of("title", "제목")),
            Map.entry("releaseDate", List.of("releaseDate", "출시일")),
            Map.entry("players", List.of("players", "인원")),
            Map.entry("creator", List.of("creator", "제작자")),
            Map.entry("language", List.of("language", "언어")),
            Map.entry("genres", List.of("genres", "장르")),
            Map.entry("licence", List.of("licence", "license", "라이선스", "라이센스")),
            Map.entry("sourceUrl", List.of("sourceUrl", "출처")),
            Map.entry("source", List.of("source", "출처구분")),
            Map.entry("unavailable", List.of("unavailable", "이용불가"))
    );

    private static final String FORMAT_TEMPLATE_FILE_NAME = "포맷-맵 데이터.csv";

    private final EscapeMapRepository repository;
    private final EscapeValidService validService;

    @Transactional
    public void synchronizeDirectory(Path directory) throws Exception {
        Path normalizedDirectory = directory.toAbsolutePath().normalize();
        List<Path> csvFiles = listCsvFiles(normalizedDirectory);

        if (csvFiles.isEmpty()) {
            throw new IllegalStateException(
                    "탈출맵 CSV 파일이 하나도 없습니다: " + normalizedDirectory
            );
        }

        List<EscapeMapCsvRow> rows = new ArrayList<>();

        for (Path csvFile : csvFiles) {
            rows.addAll(readRows(csvFile));
        }

        if (rows.isEmpty()) {
            throw new IllegalStateException(
                    "탈출맵 CSV에 데이터가 없습니다: " + normalizedDirectory
            );
        }

        List<EscapeMapSeed> validSeeds = new ArrayList<>();
        Set<String> unavailableCodes = new LinkedHashSet<>();
        int invalidCount = 0;

        // csv 파일의 모든 데이터 행 검증
        for (EscapeMapCsvRow row : rows) {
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
                    "검증을 통과한 탈출맵 CSV 행이 없습니다: " + normalizedDirectory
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

            // CSV로 추가한 데이터가 DB에 존재하지 않는 맵이라면
            if (existing == null) {
                newEscapeMaps.add(seed.toEntity());
                continue;
            }

            // CSV로 추가한 데이터가 DB의 맵 데이터와 다르면
            if (seed.applyTo(existing)) {
                updatedCount++;
            } else {
                unchangedCount++;
            }
        }

        repository.saveAll(newEscapeMaps);
        repository.flush();

        log.info(
                "탈출맵 CSV 동기화 완료. directory={}, files={}, inserted={}, updated={}, unchanged={}, deleted={}, invalid={}, total={}",
                normalizedDirectory,
                csvFiles.size(),
                newEscapeMaps.size(),
                updatedCount,
                unchangedCount,
                deletedCount,
                invalidCount,
                rows.size()
        );
    }

    public List<Path> listCsvFiles(Path directory) throws Exception {
        if (!Files.isDirectory(directory)) {
            throw new IllegalStateException(
                    "탈출맵 CSV 폴더를 찾을 수 없습니다: " + directory.toAbsolutePath()
            );
        }

        try (Stream<Path> paths = Files.list(directory)) {
            return paths
                    .filter(Files::isRegularFile)
                    .filter(this::isCsvFile)
                    .filter(path -> !path.getFileName().toString().equals(FORMAT_TEMPLATE_FILE_NAME))
                    .sorted()
                    .toList();
        }
    }

    public boolean isCsvFile(Path path) {
        return path.getFileName()
                .toString()
                .toLowerCase(Locale.ROOT)
                .endsWith(".csv");
    }

    private List<EscapeMapCsvRow> readRows(Path path) throws Exception {
        CSVFormat format = CSVFormat.DEFAULT.builder()
                .setHeader()
                .setSkipHeaderRecord(true)
                .setIgnoreEmptyLines(true)
                .setTrim(true)
                .get();

        List<EscapeMapCsvRow> rows = new ArrayList<>();

        try (BufferedReader reader = Files.newBufferedReader(path, StandardCharsets.UTF_8)) {
            skipUtf8Bom(reader);

            try (CSVParser parser = format.parse(reader)) {
                HeaderNames headers = resolveHeaders(path, parser.getHeaderMap());

                for (CSVRecord record : parser) {
                    rows.add(toRow(path, record, headers));
                }
            }
        }

        return rows;
    }

    private HeaderNames resolveHeaders(Path path, Map<String, Integer> headerMap) {
        return new HeaderNames(
                requiredHeader(path, headerMap, "code"),
                requiredHeader(path, headerMap, "quality"),
                requiredHeader(path, headerMap, "difficulty"),
                requiredHeader(path, headerMap, "playtime"),
                requiredHeader(path, headerMap, "title"),
                requiredHeader(path, headerMap, "releaseDate"),
                requiredHeader(path, headerMap, "players"),
                requiredHeader(path, headerMap, "creator"),
                requiredHeader(path, headerMap, "language"),
                requiredHeader(path, headerMap, "genres"),
                requiredHeader(path, headerMap, "licence"),
                requiredHeader(path, headerMap, "sourceUrl"),
                optionalHeader(headerMap, "source"),
                optionalHeader(headerMap, "unavailable")
        );
    }

    private String requiredHeader(Path path, Map<String, Integer> headerMap, String field) {
        String header = optionalHeader(headerMap, field);

        if (header == null) {
            throw new IllegalStateException(
                    path.getFileName() + " : 필수 헤더 누락 '" + field + "'"
            );
        }

        return header;
    }

    private String optionalHeader(Map<String, Integer> headerMap, String field) {
        return HEADER_ALIASES.get(field).stream()
                .filter(headerMap::containsKey)
                .findFirst()
                .orElse(null);
    }

    private EscapeMapCsvRow toRow(Path path, CSVRecord record, HeaderNames headers) {
        return new EscapeMapCsvRow(
                path.getFileName().toString(),
                record.getRecordNumber() + 1,
                record.get(headers.code()),
                record.get(headers.quality()),
                record.get(headers.difficulty()),
                record.get(headers.playtime()),
                record.get(headers.title()),
                record.get(headers.releaseDate()),
                record.get(headers.players()),
                record.get(headers.creator()),
                record.get(headers.language()),
                record.get(headers.genres()),
                record.get(headers.licence()),
                record.get(headers.sourceUrl()),
                headers.source() == null ? null : record.get(headers.source()),
                headers.unavailable() == null ? null : record.get(headers.unavailable())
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

    private void skipUtf8Bom(BufferedReader reader) throws Exception {
        reader.mark(1);
        int firstCharacter = reader.read();

        if (firstCharacter != '\uFEFF') {
            reader.reset();
        }
    }

    private record HeaderNames(
            String code,
            String quality,
            String difficulty,
            String playtime,
            String title,
            String releaseDate,
            String players,
            String creator,
            String language,
            String genres,
            String licence,
            String sourceUrl,
            String source,
            String unavailable
    ) {
    }
}
