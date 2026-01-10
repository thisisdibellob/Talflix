package com.example.talflix
import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import com.airbnb.lottie.LottieProperty
import com.airbnb.lottie.compose.LottieAnimation
import com.airbnb.lottie.compose.LottieCompositionSpec
import com.airbnb.lottie.compose.animateLottieCompositionAsState
import com.airbnb.lottie.compose.rememberLottieComposition
import com.airbnb.lottie.compose.rememberLottieDynamicProperties
import com.airbnb.lottie.compose.rememberLottieDynamicProperty
import kotlinx.coroutines.delay


class SplashActivity : ComponentActivity() {

    private val SPLASH_DELAY: Long = 1080 // 2초

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge() // 안드로이드 15용 추가
        super.onCreate(savedInstanceState)
        setContent {
            // Lottie 애니메이션과 타이머 기능을 하나의 Composable 함수로 묶어 호출
            SplashScreenContent(delayMillis = SPLASH_DELAY) {
                // 타이머가 끝나면 실행할 동작 (MainActivity로 이동)
                val mainIntent = Intent(this, MainActivity::class.java)
                startActivity(mainIntent)
                finish()
            }
        }
    }
}

@Composable
fun SplashScreenContent(
    delayMillis: Long,
    onTimeout: () -> Unit // 타이머 종료 시 실행할 람다 함수
) {
    // 1. 타이머 구현: Compose의 생명주기에 안전하게 동작하도록 LaunchedEffect 사용
    LaunchedEffect(Unit) {
        delay(delayMillis)
        onTimeout()
    }

    // 2. Lottie 애니메이션 표시
    Loader()
}


@Composable
fun Loader() {

    //로티 제이슨 파일 가져오기
    val composition by rememberLottieComposition(LottieCompositionSpec.Asset("logo.json"))

    //로티 애니메이션 설정
    val progress by animateLottieCompositionAsState(composition)

    // 1. 변경하려는 새로운 색상 정의 (예: 진한 파란색)
    val newColor = Color(0xFF1BC258) // Material Blue 700

// 2. 동적 속성 정의: 모든 채우기(Fill) 색상 변경
    val dynamicProperties = rememberLottieDynamicProperties(
        rememberLottieDynamicProperty(
            // 변경할 속성: 색상
            property = LottieProperty.COLOR,
            // 새로운 색상 값 (Compose Color를 Lottie가 이해하는 ARGB Int로 변환)
            value = newColor.toArgb(),
            // KeyPath: 모든 레이어(**)의 모든 채우기(Fill) 속성(Color)
            keyPath = arrayOf("**")
        )
    )

    //로티 애니메이션 뷰
    Box(
        modifier = Modifier.fillMaxSize(), // 화면 전체를 채웁니다.
        contentAlignment = Alignment.Center // Box의 내용물을 중앙으로 정렬합니다.
    ) {
        LottieAnimation(
            composition = composition,
            progress = { progress },
            modifier = Modifier
                .size(350.dp),
            dynamicProperties = dynamicProperties
        )
    }
}