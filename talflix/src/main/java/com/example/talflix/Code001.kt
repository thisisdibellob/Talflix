package com.example.talflix

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.util.Log
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.Toast
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.RecyclerView
import androidx.viewpager2.widget.ViewPager2
import com.example.talflix.databinding.Activity001Binding
import com.google.android.material.tabs.TabLayoutMediator
import com.google.firebase.Firebase
import com.google.firebase.firestore.firestore


class ImageAdapter(private val imageList: List<Int>) :
    RecyclerView.Adapter<ImageAdapter.ImageViewHolder>() {

    inner class ImageViewHolder(view: View) : RecyclerView.ViewHolder(view) {
        val imageView: ImageView = view.findViewById(R.id.imageView)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ImageViewHolder {
        val view = LayoutInflater.from(parent.context)
            .inflate(R.layout.item_image, parent, false)
        return ImageViewHolder(view)
    }

    override fun onBindViewHolder(holder: ImageViewHolder, position: Int) {
        // 리소스 ID로 이미지 설정
        holder.imageView.setImageResource(imageList[position])
    }

    override fun getItemCount(): Int = imageList.size
}




class Code001 : AppCompatActivity() {

    // 파이어스토어 초기화
    private val db = Firebase.firestore

    private var finalList = mutableListOf<Int>()

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge() // 안드로이드 15용 추가
        super.onCreate(savedInstanceState)
        val binding = Activity001Binding.inflate(layoutInflater)
        setContentView(binding.root)





        val user = hashMapOf(
            "name" to "개발자",
            "message" to "안녕 파이어스토어!",
            "timestamp" to System.currentTimeMillis()
        )

        // 3. "test_collection"이라는 컬렉션에 데이터 추가
        db.collection("test_collection")
            .add(user)
            .addOnSuccessListener { documentReference ->
                // 성공했을 때
                Log.d("FirestoreTest", "성공! 문서 ID: ${documentReference.id}")
            }
            .addOnFailureListener { e ->
                // 실패했을 때
                Log.w("FirestoreTest", "실패ㅠㅠ", e)
            }





        // 가로 모드일 때
        if (isGaro) {
            //binding.container.columnCount = 4
            var param = binding.mainView.layoutParams as ViewGroup.MarginLayoutParams
            param.setMargins(750, param.topMargin, 750, param.bottomMargin)
            binding.mainView.layoutParams = param

            binding.viewPager.layoutParams.width = (screenWidth - 750*2)
            binding.viewPager.layoutParams.height = ((screenWidth - 750*2) * 0.5625).toInt()

            param = binding.viewPager.layoutParams as ViewGroup.MarginLayoutParams
            param.setMargins(20, param.topMargin, 20, param.bottomMargin)
            binding.viewPager.layoutParams = param
        }




        // 데이터 받아오기
        val data: Array<String>? = intent.getStringArrayExtra("코드")
        var code: String = data!![0]





        // 이미지 설정
        val imageList = mutableListOf<Int>()

        for (i in 0 until 6) {
            val imageName = "img_$code${i + 1}"

            // 문자열로 리소스 ID(Int)를 찾아옴
            val resId = resources.getIdentifier(imageName, "drawable", packageName)

            // 리소스가 존재하는 경우에만 추가
            if (resId != 0) imageList.add(resId)
        }

        // ViewPager2 설정
        val viewPager = findViewById<ViewPager2>(R.id.viewPager)
        viewPager.adapter = ImageAdapter(imageList)
        //viewPager.orientation = ViewPager2.ORIENTATION_HORIZONTAL
        if (!isGaro) viewPager.layoutParams.height = (screenWidth * 0.5625).toInt()

        val tabLayout = binding.tabLayout
        TabLayoutMediator(tabLayout, viewPager) { tab, position ->
            // 여기는 원래 탭 이름을 쓰는 곳이지만,
            // 점으로만 보여줄 것이므로 아무것도 적지 않습니다.
        }.attach()





        if (code != "0") {

            //퀄리티
            if (data[1] == "1") {binding.qualityImg.setImageResource(R.drawable.icon_basic)}
            if (data[1] == "2") {binding.qualityImg.setImageResource(R.drawable.icon_standard)}
            if (data[1] == "3") {binding.qualityImg.setImageResource(R.drawable.icon_good)}
            if (data[1] == "4") {binding.qualityImg.setImageResource(R.drawable.icon_excellent)}
            if (data[1] == "5") {binding.qualityImg.setImageResource(R.drawable.icon_masterpiece)}

            //난이도
            if (data[2] == "1") {binding.levelImg.setImageResource(R.drawable.icon_easy)}
            if (data[2] == "2") {binding.levelImg.setImageResource(R.drawable.icon_normal)}
            if (data[2] == "3") {binding.levelImg.setImageResource(R.drawable.icon_hard)}
            if (data[2] == "4") {binding.levelImg.setImageResource(R.drawable.icon_veryhard)}

            //플레이타임
            if (data[3] == "1") {binding.playtimeImg.setImageResource(R.drawable.icon_5m)}
            if (data[3] == "2") {binding.playtimeImg.setImageResource(R.drawable.icon_10m)}
            if (data[3] == "3") {binding.playtimeImg.setImageResource(R.drawable.icon_15m)}
            if (data[3] == "4") {binding.playtimeImg.setImageResource(R.drawable.icon_20m)}
            if (data[3] == "5") {binding.playtimeImg.setImageResource(R.drawable.icon_30m)}
            if (data[3] == "6") {binding.playtimeImg.setImageResource(R.drawable.icon_40m)}
            if (data[3] == "7") {binding.playtimeImg.setImageResource(R.drawable.icon_1h)}
            if (data[3] == "8") {binding.playtimeImg.setImageResource(R.drawable.icon_1h30m)}
            if (data[3] == "9") {binding.playtimeImg.setImageResource(R.drawable.icon_2h)}
            if (data[3] == "10") {binding.playtimeImg.setImageResource(R.drawable.icon_3h)}

            // 제목
            binding.titleText.text = data[4]

            // 출시일
            if (data[5] == "0")
                binding.launchdayText.text = "Unknown"
            else
                binding.launchdayText.text = data[5].substring(0,4) + "년 " + data[5].substring(4,6) + "월 " + data[5].substring(6,data[5].length) + "일"

            // 인원
            if (data[6] == "0") { binding.playersText.text = "∞" }
            else { binding.playersText.text = data[6] + "명" }

            // 원산지
            if (data[7]=="1") { binding.fromText.text = "한국" }
            else if (data[7]=="2") { binding.fromText.text = "해외" }

            // 제작자
            binding.createrText.text = data[8]

            // 출처
            binding.uriText.text = data[10]

            // 장르
            var temp_text: String = ""
            if (data[9].substring(0,1) == "2") { temp_text += "점프, " }
            else if (data[9].substring(1,2) == "2") { temp_text += "미로, " }
            else if (data[9].substring(2,3) == "2") { temp_text += "플래포머, " }
            else if (data[9].substring(3,4) == "2") { temp_text += "스토리, " }
            else if (data[9].substring(4,5) == "2") { temp_text += "퍼즐, " }
            else if (data[9].substring(5,6) == "2") { temp_text += "액션, " }
            else if (data[9].substring(6,7) == "2") { temp_text += "어드벤쳐, " }
            else if (data[9].substring(7,8) == "2") { temp_text += "드로퍼, " }
            else if (data[9].substring(8,9) == "2") { temp_text += "생존, " }
            else if (data[9].substring(9,10) == "2") { temp_text += "공포, " }
            else if (data[9].substring(10,11) == "2") { temp_text += "멀티, " }
            else if (data[9].substring(11,12) == "2") { temp_text += "오픈월드, " }
            if (data[9].substring(0,1) == "1") { temp_text += "점프, " }
            if (data[9].substring(1,2) == "1") { temp_text += "미로, " }
            if (data[9].substring(2,3) == "1") { temp_text += "플래포머, " }
            if (data[9].substring(3,4) == "1") { temp_text += "스토리, " }
            if (data[9].substring(4,5) == "1") { temp_text += "퍼즐, " }
            if (data[9].substring(5,6) == "1") { temp_text += "액션, " }
            if (data[9].substring(6,7) == "1") { temp_text += "어드벤쳐, " }
            if (data[9].substring(7,8) == "1") { temp_text += "드로퍼, " }
            if (data[9].substring(8,9) == "1") { temp_text += "생존, " }
            if (data[9].substring(9,10) == "1") { temp_text += "공포, " }
            if (data[9].substring(10,11) == "1") { temp_text += "멀티, " }
            if (data[9].substring(11,12) == "1") { temp_text += "오픈월드, " }
            binding.genreText.text = temp_text.substring(0,temp_text.length-2)

            // 제작자 이름
            binding.makerName.text = data[8]
        }





        //다운로드 버튼 클릭시
        binding.downloadBtn.setOnClickListener() {
            val down_intent = Intent(Intent.ACTION_VIEW, Uri.parse(data[11]))
            //startActivity(down_intent)

            // 크롬 브라우저 강제 설정 시도
            down_intent.setPackage("com.android.chrome")

            try {
                startActivity(down_intent)
            } catch (e: Exception) {
                // 크롬이 없거나 오류 발생 시
                Toast.makeText(this, "Chrome을 찾을 수 없습니다. 기본 브라우저로 시도합니다.", Toast.LENGTH_LONG).show()
                // 기본 브라우저로 다시 시도
                val defaultIntent = Intent(Intent.ACTION_VIEW, Uri.parse(data[11]))
                if (defaultIntent.resolveActivity(packageManager) != null) {
                    startActivity(defaultIntent)
                } else {
                    Toast.makeText(this, "링크를 열 수 있는 앱이 없습니다.", Toast.LENGTH_SHORT).show()
                }
            }
        }






        //공유 버튼 클릭시
        binding.shareBtn.setOnClickListener {

//            // 텍스트 뷰에 있는 문자열을 가져옵니다.
//            val textToCopy = "talflix://post?id=$code"
//
//            // 클립보드 매니저를 가져옵니다.
//            val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
//
//            // 복사할 데이터를 ClipData 객체로 만듭니다.
//            val clip = ClipData.newPlainText("text_label", textToCopy)
//
//            // 클립보드에 데이터를 설정합니다.
//            clipboard.setPrimaryClip(clip)
//
//            // 복사가 완료되었다는 메시지를 사용자에게 보여줍니다.
//            Toast.makeText(this, "공유 링크가 복사되었습니다!", Toast.LENGTH_SHORT).show()

            // 1. 내가 설정한 scheme과 host를 조합한 딥링크 주소 만들기
            val postId = code
            val shareUrl = "talflix://post?id=talchulmapContent$postId"

            // 2. 공유 인텐트 생성
            val sendIntent: Intent = Intent().apply {
                action = Intent.ACTION_SEND
                // 공유할 텍스트 내용
                putExtra(Intent.EXTRA_TEXT, "탈플릭스 탈출맵 ${data[4]}\n$shareUrl")
                type = "text/plain"
            }

            // 3. 공유창(Chooser) 띄우기
            val shareIntent = Intent.createChooser(sendIntent, "게시물 공유하기")
            startActivity(shareIntent)

        }



        //출처 버튼 클릭시
        var uriInfo = 0
        binding.uriBtn.setOnClickListener {
            if (uriInfo == 0) {
                binding.uriText.maxLines = Int.MAX_VALUE
                uriInfo = 1
            } else if (uriInfo == 1) {
                binding.uriText.maxLines = 1
                uriInfo = 0
            }
        }



        // 제작자 버튼 클릭시
        binding.makerBtn.setOnClickListener{
            val intent = Intent(this, MyList::class.java)
            intent.putExtra("제작자", data[8]);
            startActivity(intent)
        }



        //추천작 소환
        finalList.clear()
        binding.container.removeAllViews()
        finalList = search_recommand(data[4])
        binding.container.addFrame(finalList)



        //백버튼 클릭시
        binding.backBtn.setOnClickListener {
            finish()
        }













        var check_data = 0
        var like_data = 0

        zzimList = AppPreferencesGson.loadIntList(this, "zzimList_key")
        likeList = AppPreferencesGson.loadIntList(this, "likeList_key")

        if (zzimList.contains(data[0].toInt()) == true) {
            binding.zzimFr.setBackgroundResource(R.drawable.check)
            check_data = 1
        } else {
            binding.zzimFr.setBackgroundResource(R.drawable.plus)
            check_data = 0
        }

        if (likeList.contains(data[0].toInt()) == true) {
            binding.likeFr.setBackgroundResource(R.drawable.like_fill)
            like_data = 1
        } else {
            binding.likeFr.setBackgroundResource(R.drawable.like)
            like_data = 0
        }



        binding.zzimBtn.setOnClickListener {
            if (check_data == 0) {
                binding.zzimFr.setBackgroundResource(R.drawable.check)
                zzimList.add(data[0].toInt())
                AppPreferencesGson.saveIntList(this, "zzimList_key", zzimList)
                check_data = 1
            } else {
                binding.zzimFr.setBackgroundResource(R.drawable.plus)
                zzimList.remove(data[0].toInt())
                AppPreferencesGson.saveIntList(this, "zzimList_key", zzimList)
                check_data = 0
            }
        }
        binding.likeBtn.setOnClickListener {
            if (like_data == 0) {
                binding.likeFr.setBackgroundResource(R.drawable.like_fill)
                likeList.add(data[0].toInt())
                AppPreferencesGson.saveIntList(this, "likeList_key", likeList)
                like_data = 1
            } else {
                binding.likeFr.setBackgroundResource(R.drawable.like)
                likeList.remove(data[0].toInt())
                AppPreferencesGson.saveIntList(this, "likeList_key", likeList)
                like_data = 0
            }
        }


    }




}
