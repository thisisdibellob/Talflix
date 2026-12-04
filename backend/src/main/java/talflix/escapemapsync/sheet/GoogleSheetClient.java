package talflix.escapemapsync.sheet;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.google.auth.oauth2.GoogleCredentials;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 서비스 계정으로 구글 시트를 읽고, 반영 결과 탭에 기록한다.
 * 키 파일 경로는 GOOGLE_APPLICATION_CREDENTIALS 환경변수로 지정한다.
 * 서비스 계정은 시트에 편집자로 공유되어 있어야 하며, 맵 데이터 탭은 시트의 '범위 보호'로 막아 두는 것을 권장한다.
 */
@Component
@ConditionalOnProperty(name = "talflix.escape-map.sheet.enabled", havingValue = "true")
public class GoogleSheetClient {

    // 반영 결과를 시트에 써야 하므로 읽기 전용이 아닌 범위가 필요하다
    private static final String SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets";
    private static final String BASE_URL = "https://sheets.googleapis.com/v4/spreadsheets";

    private final GoogleCredentials credentials;
    private final RestClient restClient;

    public GoogleSheetClient() {
        try {
            this.credentials = GoogleCredentials.getApplicationDefault()
                    .createScoped(List.of(SHEETS_SCOPE));
        } catch (IOException exception) {
            throw new IllegalStateException(
                    "구글 서비스 계정 키를 읽을 수 없습니다. GOOGLE_APPLICATION_CREDENTIALS 경로를 확인하세요.",
                    exception
            );
        }

        // 응답이 없을 때 스케줄러 스레드가 무한정 멈추지 않도록 타임아웃을 건다
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(Duration.ofSeconds(30));

        this.restClient = RestClient.builder()
                .requestFactory(requestFactory)
                .build();
    }

    // 스프레드시트의 탭 이름을 화면 순서대로 반환한다
    public List<String> getSheetTitles(String spreadsheetId) {
        URI uri = UriComponentsBuilder.fromUriString(BASE_URL)
                .pathSegment("{spreadsheetId}")
                .queryParam("fields", "sheets.properties.title")
                .encode()
                .buildAndExpand(spreadsheetId)
                .toUri();

        SpreadsheetResponse response = restClient.get()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, bearerToken())
                .retrieve()
                .body(SpreadsheetResponse.class);

        if (response == null || response.sheets() == null) {
            return List.of();
        }

        return response.sheets().stream()
                .map(sheet -> sheet.properties().title())
                .toList();
    }

    // 여러 범위를 한 번에 읽는다. 반환 순서는 요청한 ranges 순서와 같다
    public List<List<List<String>>> batchGetValues(String spreadsheetId, List<String> ranges) {
        UriComponentsBuilder builder = UriComponentsBuilder.fromUriString(BASE_URL)
                .pathSegment("{spreadsheetId}", "values:batchGet")
                .queryParam("majorDimension", "ROWS")
                .queryParam("valueRenderOption", "FORMATTED_VALUE");

        // 탭 이름의 한글·공백·특수문자가 안전하게 인코딩되도록 URI 변수로 넘긴다
        Map<String, Object> variables = new LinkedHashMap<>();
        variables.put("spreadsheetId", spreadsheetId);

        for (int i = 0; i < ranges.size(); i++) {
            builder.queryParam("ranges", "{range" + i + "}");
            variables.put("range" + i, ranges.get(i));
        }

        URI uri = builder.encode().buildAndExpand(variables).toUri();

        BatchGetResponse response = restClient.get()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, bearerToken())
                .retrieve()
                .body(BatchGetResponse.class);

        if (response == null || response.valueRanges() == null
                || response.valueRanges().size() != ranges.size()) {
            throw new IllegalStateException("구글 시트 응답의 범위 개수가 요청과 다릅니다.");
        }

        return response.valueRanges().stream()
                .map(valueRange -> valueRange.values() == null
                        ? List.<List<String>>of()
                        : valueRange.values())
                .toList();
    }

    // 탭을 새로 만든다. 이미 있는 이름이면 구글 API가 오류를 돌려준다
    public void addSheets(String spreadsheetId, List<String> titles) {
        if (titles.isEmpty()) {
            return;
        }

        URI uri = UriComponentsBuilder.fromUriString(BASE_URL)
                .pathSegment("{spreadsheetId}:batchUpdate")
                .encode()
                .buildAndExpand(spreadsheetId)
                .toUri();

        List<Map<String, Object>> requests = titles.stream()
                .<Map<String, Object>>map(title -> Map.of(
                        "addSheet", Map.of("properties", Map.of("title", title))
                ))
                .toList();

        restClient.post()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, bearerToken())
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("requests", requests))
                .retrieve()
                .toBodilessEntity();
    }

    // 범위의 값을 지운다(서식은 그대로 둔다)
    public void clearValues(String spreadsheetId, String range) {
        URI uri = valuesUri(spreadsheetId, range, ":clear", Map.of());

        restClient.post()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, bearerToken())
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of())
                .retrieve()
                .toBodilessEntity();
    }

    // 범위의 왼쪽 위부터 값을 덮어쓴다
    public void updateValues(String spreadsheetId, String range, List<List<Object>> values) {
        URI uri = valuesUri(spreadsheetId, range, "", Map.of("valueInputOption", "RAW"));

        restClient.put()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, bearerToken())
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("values", values))
                .retrieve()
                .toBodilessEntity();
    }

    // 표의 마지막 행 아래에 값을 추가한다
    public void appendValues(String spreadsheetId, String range, List<List<Object>> values) {
        URI uri = valuesUri(spreadsheetId, range, ":append", Map.of(
                "valueInputOption", "RAW",
                "insertDataOption", "INSERT_ROWS"
        ));

        restClient.post()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, bearerToken())
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("values", values))
                .retrieve()
                .toBodilessEntity();
    }

    // values/{range}{suffix} 주소를 만든다.
    // valueInputOption=RAW로 써서, 사유 문구가 '='로 시작해도 수식으로 실행되지 않게 한다
    private URI valuesUri(String spreadsheetId, String range, String suffix, Map<String, String> query) {
        UriComponentsBuilder builder = UriComponentsBuilder.fromUriString(BASE_URL)
                .pathSegment("{spreadsheetId}", "values", "{range}" + suffix);

        query.forEach(builder::queryParam);

        return builder.encode()
                .buildAndExpand(Map.of("spreadsheetId", spreadsheetId, "range", range))
                .toUri();
    }

    private synchronized String bearerToken() {
        try {
            credentials.refreshIfExpired();
        } catch (IOException exception) {
            // 일시적인 네트워크 문제일 수 있으므로 시트 내용 오류(IllegalStateException)와 구분한다
            throw new UncheckedIOException("구글 액세스 토큰 발급에 실패했습니다.", exception);
        }

        return "Bearer " + credentials.getAccessToken().getTokenValue();
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record SpreadsheetResponse(List<Sheet> sheets) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Sheet(SheetProperties properties) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record SheetProperties(String title) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record BatchGetResponse(List<ValueRange> valueRanges) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record ValueRange(String range, List<List<String>> values) {
    }
}
