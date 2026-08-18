package talflix.escapemap.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.domain.type.Licence;
import talflix.escapemap.domain.type.Source;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.repository.EscapeMapRepository;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import java.io.InputStream;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Component
@Profile("seed")
@RequiredArgsConstructor
public class EscapeMapDataImporter implements ApplicationRunner {

    private static final String DATA_PATH = "data/escape-map-data.json";

    private final EscapeMapRepository repository;
    private final ObjectMapper objectMapper;

    /**
     *  실행하면 JSON에 저장된 값을 DB에 저장해줌
     */
    @Override
    @Transactional
    public void run(ApplicationArguments args) throws Exception {

        // json 데이터를 바탕으로 EscapeMapSeed 생성
        List<EscapeMapSeed> seeds = readSeeds();

        // EscapeMapSeed에서 중복 데이터 있는지 검사
        validateDuplicateCodes(seeds);

        Set<String> requestedCodes = seeds.stream()
                .map(EscapeMapSeed::code)
                .collect(Collectors.toSet());

        // DB에 같은 값 존재하면 existingByCode에 저장
        Map<String, EscapeMap> existingByCode = repository.findAllByCodeIn(requestedCodes)
                .stream()
                .collect(Collectors.toMap(
                        EscapeMap::getCode,
                        Function.identity()
                ));

        List<EscapeMap> newEscapeMaps = new ArrayList<>();

        int updatedCount = 0;
        int unchangedCount = 0;

        // 모든 값을 검사하면서
        for (EscapeMapSeed seed : seeds) {

            // 이미 DB에 존재하는 값이면
            EscapeMap existing = existingByCode.get(seed.code());

            if (existing == null) {
                newEscapeMaps.add(seed.toEntity());
                continue;
            }

            // 값을 업데이트 한다
            boolean updated = seed.applyTo(existing);

            if (updated) {
                updatedCount++;
            } else {
                unchangedCount++;
            }
        }

        // DB에 저장
        repository.saveAll(newEscapeMaps);

        // 실제 SQL을 이 시점에 DB로 보내 오류 여부 확인
        repository.flush();

        log.info(
                "탈출맵 데이터 동기화 완료. inserted={}, updated={}, unchanged={}, total={}",
                newEscapeMaps.size(),
                updatedCount,
                unchangedCount,
                seeds.size()
        );
    }

    private List<EscapeMapSeed> readSeeds() throws Exception {
        ClassPathResource resource = new ClassPathResource(DATA_PATH);

        try (InputStream inputStream = resource.getInputStream()) {
            return objectMapper.readValue(
                    inputStream,
                    new TypeReference<List<EscapeMapSeed>>() {
                    }
            );
        }
    }

    private void validateDuplicateCodes(List<EscapeMapSeed> seeds) {
        Set<String> uniqueCodes = new HashSet<>();

        List<String> duplicateCodes = seeds.stream()
                .map(EscapeMapSeed::code)
                .filter(code -> !uniqueCodes.add(code))
                .distinct()
                .toList();

        if (!duplicateCodes.isEmpty()) {
            throw new IllegalStateException(
                    "초기 데이터에 중복된 작품 코드가 있습니다: "
                            + duplicateCodes
            );
        }
    }

    private record EscapeMapSeed(
            String code,
            Quality quality,
            Difficulty difficulty,
            Playtime playtime,
            String title,
            LocalDate releaseDate,
            Integer players,
            String creator,
            Language language,
            List<Genre> genres,
            String sourceUrl,
            Source source
    ) {

        private EscapeMap toEntity() {
            return EscapeMap.create(
                    code,
                    quality,
                    difficulty,
                    playtime,
                    title,
                    releaseDate,
                    players,
                    creator,
                    language,
                    genres,
                    Licence.BLANK,
                    source,
                    sourceUrl
            );
        }

        private boolean applyTo(EscapeMap escapeMap) {
            return escapeMap.updateMetadata(
                    quality,
                    difficulty,
                    playtime,
                    title,
                    releaseDate,
                    players,
                    creator,
                    language,
                    genres,
                    Licence.BLANK,
                    source,
                    sourceUrl
            );
        }
    }
}
