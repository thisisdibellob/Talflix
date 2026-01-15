package com.example.talflix

import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.res.Configuration
import android.net.Uri
import android.os.Environment
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.InputMethodManager
import android.widget.Button
import android.widget.FrameLayout
import android.widget.GridLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.core.content.ContextCompat
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken

// Context 클래스에 toast 함수를 추가
fun Context.showToast(message: String) {
    Toast.makeText(this, message, Toast.LENGTH_SHORT).show()
}

//이미지 주소 구하는 함수
fun Context.getImageResourceByName(imageName: String): Int {
    return resources.getIdentifier(imageName, "drawable", packageName)
}


//Dp값을 Px값으로 바꾸는 함수
fun convertDpToPx(context: Context, dp: Float): Int {
    val density = context.resources.displayMetrics.density
    return (dp * density).toInt()
}

//타자판 숨기기
fun Context.hideKeyboard(view: View) {
    val imm = view.context.getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
    imm.hideSoftInputFromWindow(view.windowToken, 0)
}

//타자판 띄우기
fun Context.showKeyboard(view: View) {
    if (view.requestFocus()) {
        val imm = view.context.getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
        imm.showSoftInput(view, InputMethodManager.SHOW_IMPLICIT)
    }
}


//기기 화면 가로 길이 구하는 함수
//fun getScreenWidth(context: Context): Int {
//    val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
//    val displayMetrics = DisplayMetrics()
//    windowManager.defaultDisplay.getMetrics(displayMetrics)
//    return displayMetrics.widthPixels
//}

//기기 화면 가로 길이 구하는 함수
val Context.screenWidth: Int
    get() = resources.displayMetrics.widthPixels

// code 값 -> Index 값
fun codeToIndex(code : Int): Int {
    for (i in 1..data.size-1)
        if (data[i][0].toInt() == code)
            return i
    return -1
}

// 데이터 저장
fun saveMyData(context: Context, key: String, value: String) {
    val sharedPref = context.getSharedPreferences("my_app_prefs", Context.MODE_PRIVATE)
    with (sharedPref.edit()) {
        putString(key, value)
        apply()
    }
}

// 데이터 불러오기
fun loadMyData(context: Context, key: String, defaultValue: String): String? {
    val sharedPref = context.getSharedPreferences("my_app_prefs", Context.MODE_PRIVATE)
    return sharedPref.getString(key, defaultValue)
}

// 가로 모드 확인 함수
val Context.isGaro: Boolean
    get() = resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE

// 유저취향 정보 리프래쉬
fun refreshUserLike() {
    for (i in 0..userLike.size-1) {
        if (userLike[i] > 10) {
            userLike.fill(0)
            userLike[i] = 1
        }
    }
}

//제목 검색 알고리즘
fun search_name(text: String,): MutableList<Int> {

    val finalList = mutableListOf<Int>()
    val scoreList = mutableListOf<Int>()
    val indexList = mutableListOf<Int>() //짝수전 = index값, 홀수번 = 점수값
    val jungbokList = mutableListOf<Int>()


    for (i in 0..data.size - 1) {
        val result = data[i][4].replace(" ", "")
            .contains(text.replace(" ", ""), ignoreCase = true)
        if (result) {  //제목 검색
            val score = data[i][4].length
            indexList.add(i)
            indexList.add(score)
            scoreList.add(score)
        }
    }

    jungbokList.clear()
    scoreList.sortDescending()

    for (i in 0..scoreList.size - 1) {
        for (j in 0..indexList.size - 1 step 2) {
            if (scoreList[i] == indexList[j + 1]) {
                if (jungbokList.contains(indexList[j]) == false) {
                    finalList.add(indexList[j])
                    jungbokList.add(indexList[j])
                    break
                }
            }
        }
    }
    return finalList
}



// 제작자 검색 함수
fun search_maker(text: String): MutableList<String>{
    val makerList = mutableListOf<String>()

    for (i in 0..data.size - 1) {
        val maker = data[i][8]
        val result = maker.contains(text, ignoreCase = true) && !makerList.contains(maker)
        if (result)  //제작자 검색
            makerList.add(maker)
    }
    makerList.sortBy { it.length }
    return makerList
}



fun search_recommand(text: String): MutableList<Int> {

    var finalList = mutableListOf<Int>()
    val scoreList = mutableListOf<Int>(); scoreList.add(0,0)


    for (n in 1..data.size - 1) {
        val dataText = data[n][4]
        val E = Array(text.length+1) { IntArray(dataText.length+1) { 0 } }
        for (i in 0..text.length-1) E[i][0] = i
        for (i in 0..dataText.length-1) E[0][i] = i

        for (i in 1..text.length) {
            for (j in 1..dataText.length) {
                val alpha = if (text[i-1] == dataText[j-1]) 0 else 1
                E[i][j] = minOf(E[i][j-1]+1, E[i-1][j]+1, E[i-1][j-1]+alpha)
            }
        }
        scoreList.add(E[text.length][dataText.length])

    }

    var exclude = mutableListOf<Int>(); exclude.add(0)
    for(i in 0..6) {
        // 최대값 인덱스 구하기
        finalList.add(
            scoreList.indices
                .filter { it !in exclude }
                .minByOrNull { scoreList[it] } ?: -1
        )
        exclude.add(finalList[i])
    }
    finalList.removeAt(0)

    // 편집거리 알고리즘을 사용하면 문제점 : 제목이 짧은 것들이 무조건 편집거리가 짧다
    // 그래서 제목 짧은 맵들만 추천되는 문제 발생

    // 임시 방편
    finalList = (1..data.size-1).shuffled().take(6).sorted().toMutableList()


    return finalList
}



// ViewGroup의 확장 함수로 선언
fun ViewGroup.addFrame(finalList: MutableList<Int>) {

    this.removeAllViews()

    // 가로 크기 = (전체 - 20*2 - 10)/2
    // 가로 세로 비율 16:9
    var width = (context.screenWidth
            - convertDpToPx(context, 20 * 2f)
            - convertDpToPx(context, 10f)) / 2
    var height = (width * 0.5625).toInt()

    if (context.isGaro) {  // 가로 모드일 때
        width = (context.screenWidth
                - convertDpToPx(context, 20 * 2f)
                - convertDpToPx(context, 10 * 3f)) / 4
        height = (width * 0.5625).toInt()
    }

    for (i in 0 until finalList.size) {

        // 부모 프레임 생성
        val frameLayout = FrameLayout(context).apply {
            layoutParams = LinearLayout.LayoutParams(
                width,
                height + convertDpToPx(context, 30f)
            ).apply {
                val marginInPx = convertDpToPx(context, 5f)
                setMargins(marginInPx, marginInPx, marginInPx, marginInPx)
            }

            // 자식 프레임 생성
            val frameLayout2 = FrameLayout(context).apply {
                layoutParams = FrameLayout.LayoutParams(
                    width,
                    height
                ).apply {
                    gravity = Gravity.TOP
                }

                // 버튼 생성
                val button = Button(context).apply {
                    layoutParams = FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT,
                        FrameLayout.LayoutParams.MATCH_PARENT
                    )
                    setBackgroundResource(R.color.tumyeong)

                    tag = finalList[i]

                    setOnClickListener {
                        val clickedIndex = it.tag as? Int
                        if (clickedIndex != null) {
                            val intent = Intent(context, Code001::class.java)
                            intent.putExtra("코드", data[clickedIndex])
                            context.startActivity(intent)
                        }
                    }
                }
                addView(button)

                // 썸네일 생성
                val imageView = ImageView(context).apply {
                    layoutParams = FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT,
                        FrameLayout.LayoutParams.MATCH_PARENT
                    )
                    setImageResource(context.getImageResourceByName("img_${data[finalList[i]][0]}1"))
                }
                addView(imageView)

                setBackgroundResource(R.drawable.round)
                clipToOutline = true
            }
            addView(frameLayout2)

            // 제목 설정
            val textView = TextView(context).apply {
                layoutParams = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.WRAP_CONTENT,
                    convertDpToPx(context, 30f)
                ).apply {
                    gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
                }
                text = data[finalList[i]][4]
                textSize = 12f
                setTextColor(context.getColor(R.color.minitext))
            }
            addView(textView)
        }

        // 부모(this)에 추가
        this.addView(frameLayout)
    }
}






fun ViewGroup.addFrameMini(finalList: MutableList<Int>) {


    // 가로 세로 비율 16:9
    var width = convertDpToPx(context,150.toFloat())
    var height = (width * 0.5625).toInt()


    for (i in 0 until finalList.size) {

        // 부모 프레임 생성
        val frameLayout = FrameLayout(context).apply {
            layoutParams = LinearLayout.LayoutParams(
                width,
                height + convertDpToPx(context, 40f)
            ).apply {
                val marginInPx = convertDpToPx(context, 5f)
                setMargins(marginInPx, marginInPx, marginInPx, marginInPx)
            }

            // 자식 프레임 생성
            val frameLayout2 = FrameLayout(context).apply {
                layoutParams = FrameLayout.LayoutParams(
                    width,
                    height
                ).apply {
                    gravity = Gravity.TOP
                }

                // 버튼 생성
                val button = Button(context).apply {
                    layoutParams = FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT,
                        FrameLayout.LayoutParams.MATCH_PARENT
                    )
                    setBackgroundResource(R.color.tumyeong)

                    tag = finalList[i]

                    setOnClickListener {
                        val clickedIndex = it.tag as? Int
                        if (clickedIndex != null) {
                            val intent = Intent(context, Code001::class.java)
                            intent.putExtra("코드", data[clickedIndex])
                            context.startActivity(intent)
                        }
                    }
                }
                addView(button)

                // 썸네일 생성
                val imageView = ImageView(context).apply {
                    layoutParams = FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT,
                        FrameLayout.LayoutParams.MATCH_PARENT
                    )
                    setImageResource(context.getImageResourceByName("img_${data[finalList[i]][0]}1"))
                }
                addView(imageView)

                setBackgroundResource(R.drawable.round)
                clipToOutline = true
            }
            addView(frameLayout2)

            // 제목 설정
            val textView = TextView(context).apply {
                layoutParams = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.WRAP_CONTENT,
                    convertDpToPx(context, 30f)
                ).apply {
                    gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
                }
                text = data[finalList[i]][4]
                textSize = 11f
                setTextColor(context.getColor(R.color.minitext))
            }
            addView(textView)
        }

        // 부모(this)에 추가
        this.addView(frameLayout)
    }
}





// 제작자 프레임 생성
fun ViewGroup.addFrameMaker(makerList: MutableList<String>) {

    var width = (context.screenWidth
            - convertDpToPx(context, 20 * 2f)
            - convertDpToPx(context, 10f)) / 2
    var height = (width * 0.5625).toInt()

    if (context.isGaro) {  // 가로 모드일 때
        width = (context.screenWidth
                - convertDpToPx(context, 20 * 2f)
                - convertDpToPx(context, 10 * 3f)) / 4
        height = (width * 0.5625).toInt()
    }

    for (i in 0 until makerList.size) {

        val frameLayout = FrameLayout(context).apply {
            layoutParams = LinearLayout.LayoutParams(
                width,
                height  +  convertDpToPx(context,35f)
            ).apply {
                //마진 추가 (dp 값을 px로 변환해야 함)
                val marginInDp = 5
                val marginInPx = (marginInDp * resources.displayMetrics.density + 0.5f).toInt()
                setMargins(marginInPx, marginInPx, marginInPx, marginInPx)
            }

            val frameLayout2 = FrameLayout(context).apply {
                layoutParams = FrameLayout.LayoutParams(
                    height,
                    height
                ).apply {
                    gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
                }

                //버튼 설정
                val button = Button(context).apply {
                    layoutParams = FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT,
                        FrameLayout.LayoutParams.MATCH_PARENT
                    )
                    setBackgroundResource(R.color.tumyeong)

                    setTag(makerList[i])

                    setOnClickListener {
                        val clickedIndex = it.tag as? String
                        if (clickedIndex != null) {
                            val intent = Intent(context, MyList::class.java)
                            intent.putExtra("제작자", makerList[i]);
                            context.startActivity(intent)
                        } else {
                            Toast.makeText(context, "데이터를 불러올 수 없습니다.", Toast.LENGTH_SHORT).show()
                        }
                    }
                }
                addView(button)

                //썸네일 설정
                val imageView = ImageView(context).apply {
                    layoutParams = FrameLayout.LayoutParams(
                        height,
                        height
                    )
                    setBackgroundResource(R.drawable.circle)
                }
                addView(imageView)

                clipToOutline = true
                //val imageResourceId = getImageResourceByName("img_${com.example.talflix.ui.home.dataArray[finalList[i].toInt()][0]}1")
                //imageView.setImageResource(imageResourceId) // ImageView의 src 이미지를 설정
            }
            addView(frameLayout2)

            // 제목
            val textView = TextView(context).apply {
                layoutParams = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.WRAP_CONTENT,
                    convertDpToPx(context,30.toFloat())
                ).apply {
                    gravity = Gravity.BOTTOM + Gravity.CENTER_HORIZONTAL
                }
                text = makerList[i]
                textSize = 12f
                setTextColor(getResources().getColor(R. color. minitext))
            }
            addView(textView)
        }

        this.addView(frameLayout)
    }
}



fun ViewGroup.addFramePlus(arg: String) {

    //부모 FrameLayout 인스턴스 생성
    val frameLayout = FrameLayout(context).apply {

        //레이아웃 파라미터 설정
        layoutParams = LinearLayout.LayoutParams(
            convertDpToPx(context, 84.375.toFloat()), // 가로길이
            convertDpToPx(context, 120.toFloat())  // 세로길이
        ).apply {
            //마진 추가 (dp 값을 px로 변환해야 함)
            setMargins(convertDpToPx(context,10.toFloat()), 0, 0, 0)
        }


        //자식 FrameLayout2 인스턴스 생성
        val frameLayout2 = FrameLayout(context).apply {

            //레이아웃 파라미터 설정
            layoutParams = LinearLayout.LayoutParams(
                convertDpToPx(context,84.375.toFloat()), // 가로길이
                convertDpToPx(context,84.375.toFloat())  // 세로길이
            ).apply {
                gravity = Gravity.TOP
            }
            //setBackgroundResource(R.drawable.notchoice_btn)



            //버튼 설정
            val button = Button(context).apply {
                layoutParams = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
                )
                setBackgroundResource(R.color.tumyeong)

            }
            addView(button)

            button.setOnClickListener {
                val intent = Intent(context, MyList::class.java)
                if (arg == "zzim") intent.putExtra("리스트", "찜")
                if (arg == "like") intent.putExtra("리스트", "좋아요")
                context.startActivity(intent)
            }


            //썸네일 설정
            val imageView = ImageView(context).apply {
                layoutParams = FrameLayout.LayoutParams(
                    convertDpToPx(context, 50.toFloat()),
                    convertDpToPx(context, 50.toFloat())
                ).apply {
                    gravity = Gravity.CENTER
                }
                setBackgroundResource(R.drawable.round)
                clipToOutline = true
            }
            addView(imageView)
            imageView.setImageResource(R.drawable.plus) // ImageView의 src 이미지를 설정



            val textView = TextView(context).apply {
                layoutParams = FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT
                ).apply {
                    setMargins(0, 0, 0, convertDpToPx(context,5.toFloat()))
                    gravity = Gravity.BOTTOM + Gravity.CENTER_HORIZONTAL
                }
                text = "더 보기"
                textSize = 10f //(sp 단위)
                setTextColor(ContextCompat.getColor(context, R.color.tool))
            }
            addView(textView)




        }
        addView(frameLayout2)
    }
    this.addView(frameLayout)
}




fun ViewGroup.addFrameDummy() {

    //부모 FrameLayout 인스턴스 생성
    val frameLayout = FrameLayout(context).apply {

        layoutParams = GridLayout.LayoutParams().apply {
            width = convertDpToPx(context, 20f)
            height = convertDpToPx(context, 120f)

        }

    }
    this.addView(frameLayout)
}








object AppPreferencesGson { // 싱글톤 객체

    private const val PREFS_NAME = "my_app_prefs_gson" // SharedPreferences 파일 이름
    private val gson = Gson()

    // MutableList<String> 저장 (Gson 사용)
    fun saveStringList(context: Context, key: String, list: MutableList<String>) {
        val sharedPref: SharedPreferences = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        with(sharedPref.edit()) {
            val jsonString = gson.toJson(list) // 리스트를 JSON 문자열로 변환
            putString(key, jsonString)
            apply()
        }
    }

    // MutableList<String> 불러오기 (Gson 사용)
    fun loadStringList(context: Context, key: String): MutableList<String> {
        val sharedPref: SharedPreferences = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val jsonString = sharedPref.getString(key, null) // 저장된 JSON 문자열 불러오기

        // JSON 문자열이 없으면 빈 MutableList 반환
        if (jsonString == null) {
            return mutableListOf()
        }

        // JSON 문자열을 원래 MutableList<String> 타입으로 변환
        // TypeToken을 사용하여 제네릭 타입을 Gson에게 알려줍니다.
        val type = object : TypeToken<MutableList<String>>() {}.type
        return gson.fromJson(jsonString, type)
    }

    fun saveIntList(context: Context, key: String, list: MutableList<Int>) {
        val sharedPref: SharedPreferences = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        with(sharedPref.edit()) {
            val jsonString = gson.toJson(list)
            putString(key, jsonString)
            apply()
        }
    }

    fun loadIntList(context: Context, key: String): MutableList<Int> {
        val sharedPref: SharedPreferences = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val jsonString = sharedPref.getString(key, null)
        if (jsonString == null) {
            return mutableListOf()
        }
        val type = object : TypeToken<MutableList<Int>>() {}.type
        return gson.fromJson(jsonString, type)
    }
}


