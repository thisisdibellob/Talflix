package com.example.talflix

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.KeyEvent
import android.widget.Toast
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.navigation.findNavController
import androidx.navigation.ui.setupWithNavController
import com.example.talflix.databinding.ActivityMainBinding
import com.google.android.material.bottomnavigation.BottomNavigationView
import com.google.firebase.Firebase
import com.google.firebase.appcheck.appCheck
import com.google.firebase.appcheck.debug.DebugAppCheckProviderFactory
import com.google.firebase.appcheck.playintegrity.PlayIntegrityAppCheckProviderFactory
import com.google.firebase.initialize

class MainActivity : AppCompatActivity() {

    var initTime = 0L

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {


        if(keyCode== KeyEvent.KEYCODE_BACK) {
            if (System.currentTimeMillis()-initTime>1000) {
                Toast.makeText(this, "종료할려면 한 번 더 누르세요", Toast.LENGTH_SHORT).show()
                initTime = System.currentTimeMillis()
                return true
            }
            else ActivityCompat.finishAffinity(this)
        }
        return super.onKeyDown(keyCode, event)
    }



    private lateinit var binding: ActivityMainBinding

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge() // 안드로이드 15용 추가
        super.onCreate(savedInstanceState)

        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        val navView: BottomNavigationView = binding.navView

        val navController = findNavController(R.id.nav_host_fragment_activity_main)

        navView.setupWithNavController(navController)

        binding.upBtn.hide()

        // 실행될 때 전달받은 딥링크 확인
        handleDeepLink(intent)

        // 파이어베이스 초기화 후 App Check 초기화
        Firebase.initialize(context = this)
        val firebaseAppCheck = Firebase.appCheck
        firebaseAppCheck.installAppCheckProviderFactory(
            PlayIntegrityAppCheckProviderFactory.getInstance()
            //DebugAppCheckProviderFactory.getInstance() // 애뮬레이션용 디버그 토큰
        )

    }

    // 앱이 이미 켜져 있는 상태에서 다시 딥링크를 눌렀을 때를 대비
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleDeepLink(intent)
    }

    // 딥링크 처리
    private fun handleDeepLink(intent: Intent?) {
        val data: Uri? = intent?.data

        // 1. 스키마와 호스트가 맞는지 확인 (보안 및 정확성)
        if (data != null && data.scheme == "talflix" && data.host == "post") {

            // 2. 쿼리 파라미터에서 데이터 추출 (id=123 에서 123 가져오기)
            var postId = data.getQueryParameter("id")

            if (postId != null) {
                // 3. 추출한 ID를 가지고 화면 업데이트
                postId = postId.takeLast(6)
                val intent = Intent(this, Code001::class.java)
                intent.putExtra("코드", com.example.talflix.data[codeToIndex(postId.toInt())])
                startActivity(intent)
            }
        }
    }

}