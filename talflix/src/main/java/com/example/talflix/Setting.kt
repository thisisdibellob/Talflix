package com.example.talflix

import android.os.Bundle
import android.view.View
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import com.example.talflix.databinding.SettingBinding

class Setting : AppCompatActivity() {



    private var profile_num = 1
    private var theme_num = 1
    private var question_num = 1
    private var app_num = 1


    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge() // 안드로이드 15용 추가
        super.onCreate(savedInstanceState)
        val binding = SettingBinding.inflate(layoutInflater)
        setContentView(binding.root)



        //화살표 이미지들 회전
        binding.backImg.rotation = 180f
        binding.profileSettingImg.rotation = 90f
        //binding.themeSettingImg.rotation = 90f
        binding.questionImg.rotation = 90f
        binding.appVersionImg.rotation = 90f



        //백버튼 클릭시
        binding.backBtn.setOnClickListener() {
            finish()
        }



        //컨테이너 뷰 투명 처리
        binding.profileSettingContainer.visibility = View.GONE
        //binding.themeSettingContainer.visibility = View.GONE
        binding.questionContainer.visibility = View.GONE
        binding.appVersionContainer.visibility = View.GONE



        //설정 열리기 버튼 클릭시
        binding.profileSettingBtn.setOnClickListener() {
            if ( profile_num == 1 ) { binding.profileSettingContainer.visibility = View.VISIBLE; profile_num = 0; binding.profileSettingImg.rotation = 270f
            } else if ( profile_num == 0 ) { binding.profileSettingContainer.visibility = View.GONE; profile_num = 1; binding.profileSettingImg.rotation = 90f}
        }
        /*
        binding.themeSettingBtn.setOnClickListener() {
            if ( theme_num == 1 ) { binding.themeSettingContainer.visibility = View.VISIBLE; theme_num = 0; binding.themeSettingImg.rotation = 270f
            } else if ( theme_num == 0 ) { binding.themeSettingContainer.visibility = View.GONE; theme_num = 1; binding.themeSettingImg.rotation = 90f}
        }

         */
        binding.questionBtn.setOnClickListener() {
            if ( question_num == 1 ) { binding.questionContainer.visibility = View.VISIBLE; question_num = 0; binding.questionImg.rotation = 270f
            } else if ( question_num == 0 ) { binding.questionContainer.visibility = View.GONE; question_num = 1; binding.questionImg.rotation = 90f}
        }
        binding.appVersionBtn.setOnClickListener() {
            if ( app_num == 1 ) { binding.appVersionContainer.visibility = View.VISIBLE; app_num = 0; binding.appVersionImg.rotation = 270f
            }else if ( app_num == 0 ) { binding.appVersionContainer.visibility = View.GONE; app_num = 1; binding.appVersionImg.rotation = 90f}
        }



        //프로필 선택 이미지 투명으로 초기화 함수
        fun clear_profile() {
            binding.profileImg0.setBackgroundResource(R.color.tumyeong)
            binding.profileImg1.setBackgroundResource(R.color.tumyeong)
            binding.profileImg2.setBackgroundResource(R.color.tumyeong)
            binding.profileImg3.setBackgroundResource(R.color.tumyeong)
            binding.profileImg4.setBackgroundResource(R.color.tumyeong)
        }



        //화면 시작시 프로필 선택 초기화
        clear_profile()
        if( loadMyData(this, "profile_img", "0") == "0" ) {
            binding.profileImg0.setBackgroundResource(R.drawable.check)
        } else if (loadMyData(this, "profile_img", "0") == "1") {
            binding.profileImg1.setBackgroundResource(R.drawable.check)
        } else if (loadMyData(this, "profile_img", "0") == "2") {
            binding.profileImg2.setBackgroundResource(R.drawable.check)
        } else if (loadMyData(this, "profile_img", "0") == "3") {
            binding.profileImg3.setBackgroundResource(R.drawable.check)
        } else if (loadMyData(this, "profile_img", "0") == "4") {
            binding.profileImg4.setBackgroundResource(R.drawable.check)
        }



        //프로필 선택 클릭시
        binding.profileBtn0.setOnClickListener() {
            clear_profile()
            saveMyData(this, "profile_img", "0")
            binding.profileImg0.setBackgroundResource(R.drawable.check)
        }
        binding.profileBtn1.setOnClickListener() {
            clear_profile()
            saveMyData(this, "profile_img", "1")
            binding.profileImg1.setBackgroundResource(R.drawable.check)
        }
        binding.profileBtn2.setOnClickListener() {
            clear_profile()
            saveMyData(this, "profile_img", "2")
            binding.profileImg2.setBackgroundResource(R.drawable.check)
        }
        binding.profileBtn3.setOnClickListener() {
            clear_profile()
            saveMyData(this, "profile_img", "3")
            binding.profileImg3.setBackgroundResource(R.drawable.check)
        }
        binding.profileBtn4.setOnClickListener() {
            clear_profile()
            saveMyData(this, "profile_img", "4")
            binding.profileImg4.setBackgroundResource(R.drawable.check)
        }



        //화면 시작시 프로필 이름 초기화
        binding.profileText.text = loadMyData(this, "profile_name", "프로필 이름을 입력하세요")



        //텍스트 입력
        binding.edit.addTextChangedListener(object : android.text.TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {
                // 텍스트가 변경되기 직전
                binding.profileText.visibility = View.INVISIBLE
            }

            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                // 텍스트가 변경되는 중 (문자 하나하나 입력될 때마다 호출)
                //Log.d("EditText", "현재 입력: $s"
            }

            override fun afterTextChanged(s: android.text.Editable?) {
                // 텍스트 변경이 완료된 후
                saveMyData(this@Setting, "profile_name", s.toString())
            }
        })



    }

}
