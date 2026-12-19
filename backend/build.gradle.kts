plugins {
	java
	id("org.springframework.boot") version "4.1.1"
	id("io.spring.dependency-management") version "1.1.7"
}

group = "talflix"
version = "0.0.1-SNAPSHOT"

java {
	toolchain {
		languageVersion = JavaLanguageVersion.of(17)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	compileOnly("org.projectlombok:lombok")
	annotationProcessor("org.projectlombok:lombok")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testCompileOnly("org.projectlombok:lombok")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
	testRuntimeOnly("com.h2database:h2")
	testAnnotationProcessor("org.projectlombok:lombok")

	// AWS S3
	implementation(platform("software.amazon.awssdk:bom:2.47.3"))
	implementation("software.amazon.awssdk:s3")
	implementation("software.amazon.awssdk:sesv2")
	implementation("software.amazon.awssdk:rds")
	implementation("software.amazon.awssdk:signin")
	implementation("software.amazon.jdbc:aws-advanced-jdbc-wrapper:4.3.0")

	implementation("org.springframework.boot:spring-boot-starter-jackson")

	// 구글 시트 읽기용 서비스 계정 인증
	implementation("com.google.auth:google-auth-library-oauth2-http:1.58.0")

	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-security")
	implementation("org.springframework.security:spring-security-oauth2-jose")

	runtimeOnly("org.postgresql:postgresql")

	implementation("org.springframework.boot:spring-boot-starter-flyway")
	runtimeOnly("org.flywaydb:flyway-database-postgresql")

	// 레디스 Valkey
	implementation ("org.springframework.boot:spring-boot-starter-data-redis")

	// 모니터링: Actuator + Prometheus 메트릭 노출
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	runtimeOnly("io.micrometer:micrometer-registry-prometheus")
}

tasks.withType<Test> {
	useJUnitPlatform()
}
