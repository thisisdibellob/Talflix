plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)

    // 파이어베이스
    id("com.google.gms.google-services")
}

android {
    namespace = "com.example.talflix"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.thisisdebellob.talflix"
        minSdk = 24
        targetSdk = 35
        versionCode = 36
        versionName = "talflix ver.1.3.3-1"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
    kotlinOptions {
        jvmTarget = "11"
    }
    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.11"
    }
    buildFeatures {
        viewBinding = true
        compose = true
    }
}

dependencies {

    implementation("com.google.android.material:material:1.14.0-alpha02") //네비게이션 컬러 뭐시기 안드로이드15 뭐시기
    //implementation("androidx.compose.material3:material3") // Compose Material 3 라이브러리
    implementation ("androidx.appcompat:appcompat:1.7.0") // 최신으로 업데이트되었는지 확인
    implementation("androidx.core:core-ktx:1.13.1") //bit맵 용?
    implementation("com.google.code.gson:gson:2.10.1") // 최신 버전 확인
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.appcompat)
    implementation(libs.material)
    implementation(libs.androidx.constraintlayout)
    implementation(libs.androidx.lifecycle.livedata.ktx)
    implementation(libs.androidx.lifecycle.viewmodel.ktx)
    implementation(libs.androidx.navigation.fragment.ktx)
    implementation(libs.androidx.navigation.ui.ktx)
    implementation(libs.firebase.appcheck.debug)
    testImplementation(libs.junit)
    androidTestImplementation(libs.androidx.junit)
    androidTestImplementation(libs.androidx.espresso.core)
    implementation("androidx.activity:activity-ktx:1.8.2")


    val composeBom = platform("androidx.compose:compose-bom:2024.02.00")
    implementation(composeBom)

    implementation ("com.airbnb.android:lottie-compose:6.6.6")  //로티파일 용

    // Compose 런타임 및 UI 기본 요소
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")

    // Compose Activity 통합
    implementation("androidx.activity:activity-compose:1.8.2")

    // 파이어베이스
    implementation(platform("com.google.firebase:firebase-bom:34.7.0"))
    implementation("com.google.firebase:firebase-analytics")
    implementation("com.google.firebase:firebase-firestore") // 이 줄이 있어야 firestore를 인식합니다!
    //implementation("com.google.firebase:firebase-firestore-ktx") // 코틀린 전용 확장도 추가
    implementation("com.google.firebase:firebase-storage")
    implementation("com.google.firebase:firebase-appcheck-playintegrity")
}