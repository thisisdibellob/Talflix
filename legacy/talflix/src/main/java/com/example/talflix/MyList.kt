package com.example.talflix

import android.os.Bundle
import android.view.View
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import com.example.talflix.databinding.MyListBinding

class MyList : AppCompatActivity()  {


    private var finalList = mutableListOf<Int>()



    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge() // 안드로이드 15용 추가
        super.onCreate(savedInstanceState)
        val binding = MyListBinding.inflate(layoutInflater)
        setContentView(binding.root)



        // 가로 모드일 때
        if (isGaro) {
            binding.container.columnCount = 4
        }


        //백버튼 이미지 회전
        binding.backImg.rotation = 180f

        //백버튼 클릭시
        binding.backBtn.setOnClickListener() {
            finish()
        }








        binding.container.removeAllViews()
        finalList.clear()
        zzimList = AppPreferencesGson.loadIntList(this, "zzimList_key")
        likeList = AppPreferencesGson.loadIntList(this, "likeList_key")

        val info: String? = intent.getStringExtra("리스트")

        if (info != null) {
            binding.makerProfile.visibility = View.GONE

            // 찜 화면 열었을 때
            if(info!!.equals("찜")) {
                binding.mainText.text = "내가 찜한 리스트"
                for (i in zzimList.size-1 downTo  0) {
                    val index = codeToIndex(zzimList[i])
                    finalList.add(index)
                }
                binding.container.addFrame(finalList)
            }

            // 좋아요 화면 열었을 때
            if(info!!.equals("좋아요")) {
                binding.mainText.text = "좋아요 리스트"
                for (i in likeList.size-1 downTo  0) {
                    val index = codeToIndex(likeList[i])
                    finalList.add(index)
                }
                binding.container.addFrame(finalList)
            }

        }




        // 제작자 화면 열었을 때
        val maker: String? = intent.getStringExtra("제작자")

        if (maker != null) {
            binding.makerProfile.visibility = View.VISIBLE
            binding.mainText.text = ""
            binding.makerName.text = maker

            for (i in 1..data.size-1)
                if (data[i][8] == maker)
                    finalList.add(i)

            binding.container.addFrame(finalList)
        }



    }
}