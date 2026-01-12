package com.example.talflix.ui.home

import android.content.Intent
import android.os.Bundle
import android.util.Log
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.ImageView
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.fragment.app.Fragment
import androidx.fragment.app.FragmentActivity
import androidx.viewpager2.adapter.FragmentStateAdapter
import androidx.viewpager2.widget.ViewPager2
import com.example.talflix.Code001
import com.example.talflix.convertDpToPx
import com.example.talflix.data
import com.example.talflix.databinding.FragmentHomeBinding
import com.example.talflix.databinding.MainFiveBinding
import com.example.talflix.databinding.MainFourBinding
import com.example.talflix.databinding.MainOneBinding
import com.example.talflix.databinding.MainThreeBinding
import com.example.talflix.databinding.MainTwoBinding
import com.example.talflix.getImageResourceByName
import com.example.talflix.isGaro
import com.example.talflix.screenWidth
import kotlin.math.abs
import kotlin.random.Random




class MainOne : Fragment() {
    private var _binding: MainOneBinding? = null
    private val binding get() = _binding!!
    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View? {
        _binding = MainOneBinding.inflate(inflater, container, false)
        return binding.root
    }
    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        binding.mainBtn1.setOnClickListener {
            var index = 0
            for (i in 0..data.size-1) { if (data[i][0] == "001029"){ index = i } }
            val intent = Intent(requireContext(), Code001::class.java)
            intent.putExtra("코드", data[index]); startActivity(intent)
            }
    }
}
class MainTwo : Fragment() {
    private var _binding: MainTwoBinding? = null
    private val binding get() = _binding!!
    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View? {
        _binding = MainTwoBinding.inflate(inflater, container, false)
        return binding.root
    }
    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        binding.mainBtn2.setOnClickListener {
            var index = 0
            for (i in 0..data.size-1) { if (data[i][0] == "003010"){ index = i } }
            val intent = Intent(requireContext(), Code001::class.java)
            intent.putExtra("코드", data[index]); startActivity(intent)
        }
    }
}
class MainThree : Fragment() {
    private var _binding: MainThreeBinding? = null
    private val binding get() = _binding!!
    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View? {
        _binding = MainThreeBinding.inflate(inflater, container, false)
        return binding.root
    }
    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        binding.mainBtn3.setOnClickListener {
            var index = 0
            for (i in 0..data.size-1) { if (data[i][0] == "002022"){ index = i } }
            val intent = Intent(requireContext(), Code001::class.java)
            intent.putExtra("코드", data[index]); startActivity(intent)
        }
    }
}
class MainFour : Fragment() {
    private var _binding: MainFourBinding? = null
    private val binding get() = _binding!!
    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View? {
        _binding = MainFourBinding.inflate(inflater, container, false)
        return binding.root
    }
    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        binding.mainBtn4.setOnClickListener {
            var index = 0
            for (i in 0..data.size-1) { if (data[i][0] == "401001"){ index = i } }
            val intent = Intent(requireContext(), Code001::class.java)
            intent.putExtra("코드", data[index]); startActivity(intent)
        }
    }
}
class MainFive : Fragment() {
    private var _binding: MainFiveBinding? = null
    private val binding get() = _binding!!
    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View? {
        _binding = MainFiveBinding.inflate(inflater, container, false)
        return binding.root
    }
    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        binding.mainBtn5.setOnClickListener {
            var index = 0
            for (i in 0..data.size-1) { if (data[i][0] == "003013"){ index = i } }
            val intent = Intent(requireContext(), Code001::class.java)
            intent.putExtra("코드", data[index]); startActivity(intent)
        }
    }
}
class MyFragmentpagerAdapter(activity : FragmentActivity, val fragments: List<Fragment>):
    FragmentStateAdapter(activity){

    //init { fragments = listOf(OneFragment(), TwoFragment(), ThreeFragment()) }
    override fun getItemCount(): Int {
        return Int.MAX_VALUE
    }

    override fun createFragment(position: Int): Fragment {
        val actualPosition = position % fragments.size
        return fragments[actualPosition]
    }

}













//뷰페이저 이펙트
class SlideAndZoomPageTransformer(private val minScale: Float = 0.9f) : ViewPager2.PageTransformer {

    override fun transformPage(view: View, position: Float) {
        view.apply {
            val pageWidth = width

            when {
                position < -1 -> {
                    alpha = 0f
                    scaleX = minScale
                    scaleY = minScale
                    translationX = -pageWidth * (1 - minScale) / 2
                }
                position <= 0 -> {
                    translationX = pageWidth * position
                    val scaleFactor = minScale + (1 - minScale) * (1 - abs(position))
                    scaleX = scaleFactor
                    scaleY = scaleFactor
                    alpha = 1 + position
                }
                position <= 1 -> {
                    translationX = pageWidth * position
                    val scaleFactor = minScale + (1 - minScale) * (1 - abs(position))
                    scaleX = scaleFactor
                    scaleY = scaleFactor
                    alpha = 1 - position
                }
                else -> {
                    alpha = 0f
                    scaleX = minScale
                    scaleY = minScale
                    translationX = pageWidth * (1 - minScale) / 2
                }
            }
        }
    }
}












class HomeFragment : Fragment() {

    private var _binding: FragmentHomeBinding? = null
    private val binding get() = _binding!!

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {


        //툴바 꺼져
        (activity as? AppCompatActivity)?.supportActionBar?.hide()

        _binding = FragmentHomeBinding.inflate(inflater, container, false)
        val root: View = binding.root






        val fragmentList = listOf(
            MainOne(),
            MainTwo(),
            MainThree(),
            MainFour(),
            MainFive()
        )

        val adapter = MyFragmentpagerAdapter(requireActivity(), fragmentList)
        binding.viewPager2.adapter = adapter

        binding.viewPager2.setPageTransformer(SlideAndZoomPageTransformer())

        val initialPosition = Int.MAX_VALUE / 2
        val middle = initialPosition % fragmentList.size
        binding.viewPager2.setCurrentItem(initialPosition-middle+3, false)





        return root
    }









    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        if (requireContext().isGaro) {
            var width = (requireContext().screenWidth
                    - convertDpToPx(requireContext(), 200 * 2f))
            var height = (width * 0.5625).toInt()
            binding.viewPager2.layoutParams.width = width
            binding.viewPager2.layoutParams.height = height

        }






        // 디버깅
//        var de3 = 0; var de4 = 0; var de5 = 0; var de6 = 0; var de7 = 0
//        var de8 = 0; var de9 = 0; var de10 = 0; var de11 = 0; var de12 = 0
//        var de13 = 0; var de14 = 0; var de15 = 0; var de16 = 0; var de17 = 0; var de18 = 0
//
//        for (i in 0..data.size-1) {
//            if (data[i][9].length != 12) { Log.d("디버깅   ", "버그 인덱스 : ${data[i][0]}") }
//            if (data[i][9].substring(3,4) == "2") { de3++ }
//            if (data[i][9].substring(0,1) == "2") { de4++ }
//            if (data[i][3] == "1") { de5++ }
//            if (data[i][2] == "3") { de6++ }
//            if (data[i][3].toInt() >= 7) { de7++ }
//            if (data[i][7] == "2") { de8++ } //국가코드 = 2
//            if (data[i][9].substring(4,5) == "2") { de9++ } // 퍼즐
//            if (data[i][1].toInt() >= 3) { de10++ } //퀄리티
//            if (data[i][9].substring(5,6) == "2") { de11++ } //액션
//            if (data[i][9].substring(7,8) == "2") { de12++ } //드로퍼
//            if (data[i][9].substring(10,11) == "2") { de13++ } //멀티
//            if (data[i][9].substring(9,10) == "2") { de14++ } //공포
//            if (data[i][9].substring(6,7) == "2") { de15++ } //어드벤쳐
//            if (data[i][9].substring(0,1) == "2" && data[i][7] == "2") { de16++ } //해외 파쿠르
//            if (data[i][1] == "5") { de17++ } //씹명작
//            if (data[i][6] == "1") { de18++ } //1인용
//        }
//        Log.d("카탈로그   ", "전채 개수 : ${data.size}")
//        Log.d("카탈로그   ", "3.스토리 갯수 : $de3")
//        Log.d("카탈로그   ", "4.점프맵 갯수 : $de4")
//        Log.d("카탈로그   ", "5.간단한 갯수 : $de5")
//        Log.d("카탈로그   ", "6.난이도최상 갯수 : $de6")
//        Log.d("카탈로그   ", "7.대규모 갯수 : $de7")
//        Log.d("카탈로그   ", "8.해외 갯수 : $de8")
//        Log.d("카탈로그   ", "10.퀄리티굿 갯수 : $de10")
//        Log.d("카탈로그   ", "11.액션 갯수 : $de11")
//        Log.d("카탈로그   ", "12.드로퍼 갯수 : $de12")
//        Log.d("카탈로그   ", "13.멀티 갯수 : $de13")
//        Log.d("카탈로그   ", "14.공포 갯수 : $de14")
//        Log.d("카탈로그   ", "15.어드벤쳐 갯수 : $de15")
//        Log.d("카탈로그   ", "16.해외파쿠르 갯수 : $de16")
//        Log.d("카탈로그   ", "17.씹명작 갯수 : $de17")
//        Log.d("카탈로그   ", "18.1인용 갯수 : $de18")













        fun generateUniqueRandomNumbers(
            count: Int,         // 필요한 난수의 개수
            min: Int,           // 난수 최소값 (포함)
            max: Int            // 난수 최대값 (포함)
        ): Set<Int> {
            require(count <= (max - min + 1)) { // 난수 범위 내에서 count가 가능한지 검증
                "요청된 난수 개수가 범위 내에서 생성 가능한 최대 개수를 초과합니다."
            }

            val uniqueNumbers = mutableSetOf<Int>() // 중복을 허용하지 않는 Set
            val random = Random.Default            // 기본 Random 인스턴스

            while (uniqueNumbers.size < count) {
                val randomNumber = random.nextInt(min, max + 1) // min부터 max까지의 난수 생성
                uniqueNumbers.add(randomNumber) // Set에 추가 (중복이면 자동으로 무시됨)
            }

            return uniqueNumbers // 완성된 Set 반환
        }





        var miniList_1 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_2 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_3 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_4 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_5 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_6 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_7 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_8 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_9 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_10 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_11 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_12 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_13 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_14 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_15 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_16 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_17 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)
        var miniList_18 = arrayOf(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20)

        var finalList = arrayOf("1", "2", "3", "4", "5", "6", "7","8","9","10",
            "11", "12", "13", "14", "15", "16", "17","18","19","20")
        val tempList = mutableListOf<String>()
        var userLike: String = "02000000000"
        /*
        userLike = userLike.replaceRange(0, 1, (userLike.substring(0,1).toInt() + 1).toString() )
         */





        //1. 추천 콘텐츠 (리스트 설정)
        var max = 0
        for (i in 0..userLike.length-1) {
            if (userLike.substring(i,i+1).toInt() > userLike.substring(max,max+1).toInt()) {
                max = i
            }
        }

        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][9].substring(max,max+1).toInt() == 2) {
                tempList.add( i.toString() )
            }
        }
            //부족하면 한 번 더
        if (tempList.size-1 < 20) {
            for (i in 0..data.size-1) {
                if (data[i][9].substring(max,max+1).toInt() == 1) {
                    tempList.add( i.toString() )
                }
            }
        }
        var randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            finalList[i] = tempList[randomNum[i]]
        }
        for (i in 0..randomNum.size-1) {
            miniList_1[i] = finalList[i].toInt()
        }



        //2. 최신작 (리스트 설정)
        tempList.clear()
        val newList = arrayOf("1", "2", "3", "4", "5", "6", "7", "8", "9", "10",
            "11", "12", "13", "14", "15", "16", "17", "18", "19", "20") //[0]이 날짜 제일 큰 값
        for (i in 0..data.size-1) {
            for (j in 19 downTo 0) {
                if (data[i][5].toInt() >= newList[j].toInt()) {
                    if (j == 19) {
                        newList[j] = data[i][5]
                        finalList[j] = i.toString()
                    } else {
                        newList[j+1] = newList[j]
                        newList[j] = data[i][5]
                        finalList[j+1] = finalList[j]
                        finalList[j] = i.toString()
                    }
                }
            }
        }
        for (i in 0..20-1) {
            miniList_2[i] = finalList[i].toInt()
        }



        //3. 스토리 (리스트 설정)
        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][9].substring(3,4) == "2") {
                tempList.add( i.toString() )
            }
        }
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            miniList_3[i] = tempList[randomNum[i]].toInt()
        }


        //4. 점프맵 (리스트 설정)
        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][9].substring(0,1) == "2") {
                tempList.add( i.toString() )
            }
        }
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            miniList_4[i] = tempList[randomNum[i]].toInt()
        }



        //5. 간단한 (리스트 설정)
        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][3] == "1") {
                tempList.add( i.toString() )
            }
        }
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            miniList_5[i] = tempList[randomNum[i]].toInt()
        }



        //6. 난이도 최상 (리스트 설정)
        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][2] == "3") {
                tempList.add( i.toString() )
            }
        }
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()

        for(i in 0..randomNum.size-1){
            miniList_6[i] = tempList[randomNum[i]].toInt()
        }



        //7. 대규모 (리스트 설정)
        tempList.clear()

        for (i in 0..data.size-1) {
            if (data[i][3].toInt() >= 7) {
                tempList.add( i.toString() )
            }
        }
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            miniList_7[i] = tempList[randomNum[i]].toInt()
        }



        //8. 해외 (리스트 설정)
        tempList.clear()

        for (i in 0..data.size-1) {
            if (data[i][7] == "2") {
                tempList.add( i.toString() )
            }
        }
        Log.d("나나나나나나나", "해외:       ${tempList}")
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            finalList[i] = tempList[randomNum[i]]
        }
        for (i in 0..randomNum.size-1) {
            miniList_8[i] = finalList[i].toInt()
        }



        //9. 퍼즐 (리스트 설정)
        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][9].substring(4,5) == "2") {
                tempList.add( i.toString() )
            }
        }
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            miniList_9[i] = tempList[randomNum[i]].toInt()
        }



        //10. 퀄리티 good (리스트 설정)
        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][1].toInt() >= 3) {
                tempList.add( i.toString() )
            }
        }
        Log.d("나나나나나나나", "퀄리티 good: ${tempList}")
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            miniList_10[i] = tempList[randomNum[i]].toInt()
        }



        //11. 액션 (리스트 설정)
        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][9].substring(5,6) == "2") {
                tempList.add( i.toString() )
            }
        }
        Log.d("나나나나나나나", "액션:       ${tempList}")
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            miniList_11[i] = tempList[randomNum[i]].toInt()
        }



        //12. 드로퍼 (리스트 설정)
        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][9].substring(7,8) == "2") {
                tempList.add( i.toString() )
            }
        }
        Log.d("나나나나나나나", "드로퍼:     ${tempList}")
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            miniList_12[i] = tempList[randomNum[i]].toInt()
        }



        //13. 공포 (리스트 설정)
        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][9].substring(9,10) == "2") {
                tempList.add( i.toString() )
            }
        }
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            miniList_13[i] = tempList[randomNum[i]].toInt()
        }



        //14. 1인용 (리스트 설정)
        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][6] == "1") {
                tempList.add( i.toString() )
            }
        }
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            miniList_14[i] = tempList[randomNum[i]].toInt()
        }




        //15. 어드벤쳐 (리스트 설정)
        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][9].substring(6,7) == "2") {
                tempList.add( i.toString() )
            }
        }
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            miniList_15[i] = tempList[randomNum[i]].toInt()
        }



        //16. 씹명작 (리스트 설정)
        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][1] == "5") {
                tempList.add( i.toString() )
            }
        }
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            miniList_16[i] = tempList[randomNum[i]].toInt()
        }



        //17. 해외명작파쿠르 (리스트 설정)
        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][9].substring(0,1) == "2" && data[i][7] == "2" && data[i][1].toInt() >= 3) {
                tempList.add( i.toString() )
            }
        }
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            miniList_17[i] = tempList[randomNum[i]].toInt()
        }



        //18. 멀티 (리스트 설정)
        tempList.clear()
        for (i in 0..data.size-1) {
            if (data[i][9].substring(7,8) == "2") {
                tempList.add( i.toString() )
            }
        }
        /*
        randomNum = generateUniqueRandomNumbers(20, 0, tempList.size-1).toList()
        for(i in 0..randomNum.size-1){
            finalList[i] = tempList[randomNum[i]]
        }
        for (i in 0..randomNum.size-1) {
            miniList_13[i] = finalList[i].toInt()
        }
         */







        // 콘텐츠 별 이미지, 제목, 버튼 설정
        for (i in 1..17) {  // i = 카테고리 갯수
            for (j in 0..19) {
                // 뷰의 ID 값을 동적으로 가져오기 (문자열 -> ID 정수)
                val imgResId = resources.getIdentifier("miniscroll${i}_img${j + 1}", "id", requireContext().packageName)
                val textResId = resources.getIdentifier("miniscroll${i}_text${j + 1}", "id", requireContext().packageName)
                val btnId = resources.getIdentifier("miniscroll${i}_btn${j + 1}", "id", requireContext().packageName)

                // 해당 ID로 뷰 찾기
                val imageView = view.findViewById<ImageView>(imgResId)
                val textView = view.findViewById<TextView>(textResId)
                val btn = view.findViewById<Button>(btnId)

                // 데이터에서 값 가져오기
                val currentMiniList = when(i) {
                    1 -> miniList_1; 2 -> miniList_2; 3 -> miniList_3; 4 -> miniList_4
                    5 -> miniList_5; 6 -> miniList_6; 7 -> miniList_7; 8 -> miniList_8
                    9 -> miniList_9; 10 -> miniList_10; 11 -> miniList_11; 12 -> miniList_12
                    13 -> miniList_13; 14 -> miniList_14; 15 -> miniList_15; 16 -> miniList_16
                    17 -> miniList_17; else -> miniList_1
                }

                val code = currentMiniList[j]

                // 이미지 변경
                val imageName = "img_${data[code][0]}1"
                imageView.setImageResource(requireContext().getImageResourceByName(imageName))

                // 제목 변경
                textView.text = data[code][4]

                // 버튼 설정
                btn?.setOnClickListener{
                    val intent = Intent(requireContext(), Code001::class.java)
                    intent.putExtra("코드", data[code])
                    startActivity(intent) }
            }
        }








        // 오리지널
        val ori_num = 11 // 오리지널 갯수
        var ori = mutableListOf<Int>()

        for (i in 1..ori_num) {
            for (j in data.size-1 downTo 1) {
                if (data[j][0] == "${901000+i}"){
                    ori.add(j)
                }
            }
        }

        // 콘텐츠 별 이미지, 제목, 버튼 설정
        for (i in 0..ori_num-1) {
            // 뷰의 ID 값을 동적으로 가져오기 (문자열 -> ID 정수)
            val imgResId = resources.getIdentifier("middlescroll2_img${i + 1}", "id", requireContext().packageName)
            val textResId = resources.getIdentifier("middlescroll2_text${i + 1}", "id", requireContext().packageName)
            val btnId = resources.getIdentifier("middlescroll2_btn${i + 1}", "id", requireContext().packageName)

            // 해당 ID로 뷰 찾기
            val imageView = view.findViewById<ImageView>(imgResId)
            val textView = view.findViewById<TextView>(textResId)
            val btn = view.findViewById<Button>(btnId)


            val code = ori[i]

            // 이미지 변경
            val imageName = "img_${data[code][0]}1"
            imageView.setImageResource(requireContext().getImageResourceByName(imageName))

            // 제목 변경
            textView.text = data[code][4]

            // 버튼 설정
            btn?.setOnClickListener{
                val intent = Intent(requireContext(), Code001::class.java)
                intent.putExtra("코드", data[code])
                startActivity(intent) }
        }






    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}