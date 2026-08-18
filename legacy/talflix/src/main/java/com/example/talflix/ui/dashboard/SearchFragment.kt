package com.example.talflix.ui.dashboard

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.appcompat.app.AppCompatActivity
import androidx.fragment.app.Fragment
import com.example.talflix.R
import com.example.talflix.addFrame
import com.example.talflix.addFrameMaker
import com.example.talflix.data
import com.example.talflix.databinding.FragmentSearchBinding
import com.example.talflix.hideKeyboard
import com.example.talflix.isGaro
import com.example.talflix.search_maker
import com.example.talflix.search_name
import com.example.talflix.showKeyboard
import com.google.android.material.floatingactionbutton.FloatingActionButton
import com.google.android.material.tabs.TabLayout


class SearchFragment : Fragment() {

    private var _binding: FragmentSearchBinding? = null
    private val binding get() = _binding!!









    //검색창 제거 함수
    fun deleteSearchText() {
        binding.searchEdit.clearFocus()
        requireContext().hideKeyboard(binding.searchEdit)
        binding.searchEdit.text.clear()
        binding.searchText.visibility = View.VISIBLE
        binding.xicon.visibility = View.GONE
        binding.editBtn.visibility = View.VISIBLE
        binding.searchEdit.visibility = View.GONE
        finalList.clear()
        binding.container.removeAllViews()
        binding.container2.removeAllViews()
    }













    private var choicedata: Array<String> = arrayOf("0", "0", "0", "0", "0", "0", "0", "0", "0", "0", "0")

    private val tempList = mutableListOf<Int>()

    private var finalList = mutableListOf<Int>()
    private var makerList = mutableListOf<String>()




    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {

        _binding = FragmentSearchBinding.inflate(inflater, container, false)
        val root: View = binding.root

        //툴바 꺼져
        (activity as? AppCompatActivity)?.supportActionBar?.hide()




        // 가로 모드일 때
        if (requireContext().isGaro) {
            binding.container.columnCount = 4
            binding.container2.columnCount = 4
        }



        //선택 알고리즘
        fun choice_algorithm () {

            deleteSearchText()
            binding.tabs.visibility = View.INVISIBLE

            tempList.clear()
            finalList.clear()
            binding.container.removeAllViews()
            binding.container2.removeAllViews()
            var num = 0

            //첫번째, 순서값 templist에 추가
            for (i in 0..10) {
                if (choicedata[i].toInt() !== 0) {
                    if ( i != 9) {
                        for (j in 0..data.size-1) {
                            if (choicedata[i] == data[j][i]) {
                                tempList.add(j)
                            }
                        }
                        break
                    } else { //장르일 경우
                        //메인장르인거 먼저 추가
                        for (j in 0..data.size-1) {
                            if ((data[j][9].substring(choicedata[i].toInt()-1,choicedata[i].toInt())).toInt() == 2) {
                                tempList.add(j)
                            }
                        }
                        //그다음 서브장르인거 추가
                        for (j in 0..data.size-1) {
                            if ((data[j][9].substring(choicedata[i].toInt()-1,choicedata[i].toInt())).toInt() == 1) {
                                tempList.add(j)
                            }
                        }
                        break
                    }
                }
                num++
            }
            finalList.addAll(tempList)

            //이후, 순서값 finallist에 추가
            for (i in num+1..10) {
                if (choicedata[i].toInt() !== 0) {
                    finalList.clear()
                    if(i != 9) {
                        for (j in 0..tempList.size-1) {
                            if (choicedata[i] == data[tempList[j]][i] ) {
                                finalList.add( tempList[j] )
                            }
                        }
                        tempList.clear()
                        tempList.addAll(finalList)
                    } else {
                        //메인장르인거 먼저 추가
                        for (j in 0..tempList.size-1) {
                            if ((data[tempList[j]][9].substring(choicedata[i].toInt()-1,choicedata[i].toInt())).toInt() == 2) {
                                finalList.add( tempList[j] )
                            }
                        }
                        //그다음 서브장르인거 추가
                        for (j in 0..tempList.size-1) {
                            if ((data[tempList[j]][9].substring(choicedata[i].toInt()-1,choicedata[i].toInt())).toInt() == 1) {
                                finalList.add( tempList[j] )
                            }
                        }
                        tempList.clear()
                        tempList.addAll(finalList)
                    }
                }
            }



            binding.container.addFrame(finalList)
        }



        fun all_close_quality_btn () {
            binding.tabs.visibility = View.INVISIBLE
            binding.qualityBasicFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.qualityStandardFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.qualityGoodFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.qualityExcellentFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.qualityMasterpieceFr.setBackgroundResource(R.drawable.notchoice_btn)
        }
        fun all_close_level_btn () {
            binding.tabs.visibility = View.INVISIBLE
            binding.levelEasyFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.levelNormalFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.levelHardFr.setBackgroundResource(R.drawable.notchoice_btn)
        }
        fun all_close_playtime_btn () {
            binding.tabs.visibility = View.INVISIBLE
            binding.playtime5mFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.playtime10mFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.playtime15mFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.playtime20mFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.playtime30mFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.playtime40mFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.playtime1hFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.playtime1h30mFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.playtime2hFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.playtime3hFr.setBackgroundResource(R.drawable.notchoice_btn)
        }
        fun all_close_from_btn () {
            binding.tabs.visibility = View.INVISIBLE
            binding.fromKoreaFr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.fromGlobalFr.setBackgroundResource(R.drawable.notchoice_btn)
        }
        fun all_close_genre_btn () {
            binding.tabs.visibility = View.INVISIBLE
            binding.genre1Fr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.genre2Fr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.genre3Fr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.genre4Fr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.genre5Fr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.genre6Fr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.genre7Fr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.genre8Fr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.genre9Fr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.genre10Fr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.genre11Fr.setBackgroundResource(R.drawable.notchoice_btn)
            binding.genre12Fr.setBackgroundResource(R.drawable.notchoice_btn)
        }




        //화면 켜지면서 데이터 초기화
        for(i in 0..choicedata.size-1) {
            choicedata[i] = "0"
        }

        fun clear_check () {
            for(i in 0..choicedata.size-1) {
                if (choicedata[i] == "0") {
                    tempList.clear()
                    binding.container.removeAllViews()
                }
            }
        }



        binding.qualityBasicBtn.setOnClickListener{
            if(choicedata[1] == "1") {  //중복 클릭시
                binding.qualityBasicFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[1] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_quality_btn ()
                binding.qualityBasicFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[1] = "1"
                choice_algorithm()
            }
        }
        binding.qualityStandardBtn.setOnClickListener{
            if(choicedata[1] == "2") {
                binding.qualityStandardFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[1] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {
                all_close_quality_btn ()
                binding.qualityStandardFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[1] = "2"
                choice_algorithm()
            }
        }
        binding.qualityGoodBtn.setOnClickListener{
            if(choicedata[1] == "3") {
                binding.qualityGoodFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[1] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {
                all_close_quality_btn ()
                binding.qualityGoodFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[1] = "3"
                choice_algorithm()
            }
        }
        binding.qualityExcellentBtn.setOnClickListener{
            if(choicedata[1] == "4") {
                binding.qualityExcellentFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[1] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {
                all_close_quality_btn ()
                binding.qualityExcellentFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[1] = "4"
                choice_algorithm()
            }
        }
        binding.qualityMasterpieceBtn.setOnClickListener{
            if(choicedata[1] == "5") {
                binding.qualityMasterpieceFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[1] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {
                all_close_quality_btn ()
                binding.qualityMasterpieceFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[1] = "5"
                choice_algorithm()
            }
        }



        binding.levelEasyBtn.setOnClickListener{
            if(choicedata[2] == "1") {  //중복 클릭시
                binding.levelEasyFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[2] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_level_btn()
                binding.levelEasyFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[2] = "1"
                choice_algorithm()
            }
        }
        binding.levelNormalBtn.setOnClickListener{
            if(choicedata[2] == "2") {  //중복 클릭시
                binding.levelNormalFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[2] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_level_btn()
                binding.levelNormalFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[2] = "2"
                choice_algorithm()
            }
        }
        binding.levelHardBtn.setOnClickListener{
            if(choicedata[2] == "3") {  //중복 클릭시
                binding.levelHardFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[2] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_level_btn()
                binding.levelHardFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[2] = "3"
                choice_algorithm()
            }
        }



        binding.playtime5mBtn.setOnClickListener{
            if(choicedata[3] == "1") {  //중복 클릭시
                binding.playtime5mFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[3] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_playtime_btn()
                binding.playtime5mFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[3] = "1"
                choice_algorithm()
            }
        }
        binding.playtime10mBtn.setOnClickListener{
            if(choicedata[3] == "2") {  //중복 클릭시
                binding.playtime10mFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[3] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_playtime_btn()
                binding.playtime10mFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[3] = "2"
                choice_algorithm()
            }
        }
        binding.playtime15mBtn.setOnClickListener{
            if(choicedata[3] == "3") {  //중복 클릭시
                binding.playtime15mFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[3] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_playtime_btn()
                binding.playtime15mFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[3] = "3"
                choice_algorithm()
            }
        }
        binding.playtime20mBtn.setOnClickListener{
            if(choicedata[3] == "4") {  //중복 클릭시
                binding.playtime20mFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[3] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_playtime_btn()
                binding.playtime20mFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[3] = "4"
                choice_algorithm()
            }
        }
        binding.playtime30mBtn.setOnClickListener{
            if(choicedata[3] == "5") {  //중복 클릭시
                binding.playtime30mFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[3] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_playtime_btn()
                binding.playtime30mFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[3] = "5"
                choice_algorithm()
            }
        }
        binding.playtime40mBtn.setOnClickListener{
            if(choicedata[3] == "6") {  //중복 클릭시
                binding.playtime40mFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[3] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_playtime_btn()
                binding.playtime40mFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[3] = "6"
                choice_algorithm()
            }
        }
        binding.playtime1hBtn.setOnClickListener{
            if(choicedata[3] == "7") {  //중복 클릭시
                binding.playtime1hFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[3] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_playtime_btn()
                binding.playtime1hFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[3] = "7"
                choice_algorithm()
            }
        }
        binding.playtime1h30mBtn.setOnClickListener{
            if(choicedata[3] == "8") {  //중복 클릭시
                binding.playtime1h30mFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[3] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_playtime_btn()
                binding.playtime1h30mFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[3] = "8"
                choice_algorithm()
            }
        }
        binding.playtime2hBtn.setOnClickListener{
            if(choicedata[3] == "9") {  //중복 클릭시
                binding.playtime2hFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[3] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_playtime_btn()
                binding.playtime2hFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[3] = "9"
                choice_algorithm()
            }
        }
        binding.playtime3hBtn.setOnClickListener{
            if(choicedata[3] == "10") {  //중복 클릭시
                binding.playtime3hFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[3] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_playtime_btn()
                binding.playtime3hFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[3] = "10"
                choice_algorithm()
            }
        }



        binding.genre1Btn.setOnClickListener{
            if(choicedata[9] == "1") {  //중복 클릭시
                binding.genre1Fr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[9] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_genre_btn()
                binding.genre1Fr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[9] = "1"
                choice_algorithm()
            }
        }
        binding.genre2Btn.setOnClickListener{
            if(choicedata[9] == "2") {  //중복 클릭시
                binding.genre2Fr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[9] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_genre_btn()
                binding.genre2Fr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[9] = "2"
                choice_algorithm()
            }
        }
        binding.genre3Btn.setOnClickListener{
            if(choicedata[9] == "3") {  //중복 클릭시
                binding.genre3Fr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[9] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_genre_btn()
                binding.genre3Fr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[9] = "3"
                choice_algorithm()
            }
        }
        binding.genre4Btn.setOnClickListener{
            if(choicedata[9] == "4") {  //중복 클릭시
                binding.genre4Fr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[9] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_genre_btn()
                binding.genre4Fr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[9] = "4"
                choice_algorithm()
            }
        }
        binding.genre5Btn.setOnClickListener{
            if(choicedata[9] == "5") {  //중복 클릭시
                binding.genre5Fr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[9] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_genre_btn()
                binding.genre5Fr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[9] = "5"
                choice_algorithm()
            }
        }
        binding.genre6Btn.setOnClickListener{
            if(choicedata[9] == "6") {  //중복 클릭시
                binding.genre6Fr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[9] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_genre_btn()
                binding.genre6Fr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[9] = "6"
                choice_algorithm()
            }
        }
        binding.genre7Btn.setOnClickListener{
            if(choicedata[9] == "7") {  //중복 클릭시
                binding.genre7Fr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[9] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_genre_btn()
                binding.genre7Fr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[9] = "7"
                choice_algorithm()
            }
        }
        binding.genre8Btn.setOnClickListener{
            if(choicedata[9] == "8") {  //중복 클릭시
                binding.genre8Fr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[9] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_genre_btn()
                binding.genre8Fr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[9] = "8"
                choice_algorithm()
            }
        }
        binding.genre9Btn.setOnClickListener{
            if(choicedata[9] == "9") {  //중복 클릭시
                binding.genre9Fr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[9] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_genre_btn()
                binding.genre9Fr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[9] = "9"
                choice_algorithm()
            }
        }
        binding.genre10Btn.setOnClickListener{
            if(choicedata[9] == "10") {  //중복 클릭시
                binding.genre10Fr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[9] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_genre_btn()
                binding.genre10Fr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[9] = "10"
                choice_algorithm()
            }
        }
        binding.genre11Btn.setOnClickListener{
            if(choicedata[9] == "11") {  //중복 클릭시
                binding.genre11Fr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[9] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_genre_btn()
                binding.genre11Fr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[9] = "11"
                choice_algorithm()
            }
        }
        binding.genre12Btn.setOnClickListener{
            if(choicedata[9] == "12") {  //중복 클릭시
                binding.genre12Fr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[9] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_genre_btn()
                binding.genre12Fr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[9] = "12"
                choice_algorithm()
            }
        }
        binding.fromKoreaBtn.setOnClickListener{
            if(choicedata[7] == "1") {  //중복 클릭시
                binding.fromKoreaFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[7] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_from_btn()
                binding.fromKoreaFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[7] = "1"
                choice_algorithm()
            }
        }
        binding.fromGlobalBtn.setOnClickListener{
            if(choicedata[7] == "2") {  //중복 클릭시
                binding.fromGlobalFr.setBackgroundResource(R.drawable.notchoice_btn)
                choicedata[7] = "0"
                binding.container.removeAllViews()
                choice_algorithm()
            } else {    //첫 클릭시
                all_close_from_btn()
                binding.fromGlobalFr.setBackgroundResource(R.drawable.choice_btn)
                choicedata[7] = "2"
                choice_algorithm()
            }
        }













        // 탭 설정
        binding.tabs.addOnTabSelectedListener(object : TabLayout.OnTabSelectedListener {
            override fun onTabSelected(tab: TabLayout.Tab?) {

                if (tab?.text == "제목") {
                    binding.container.visibility = View.VISIBLE
                    binding.container2.visibility = View.GONE
                }
                if (tab?.text == "제작자"){
                    binding.container.visibility = View.GONE
                    binding.container2.visibility = View.VISIBLE
                }
            }

            override fun onTabReselected(tab: TabLayout.Tab?) {
                //선택된 탭을 다시 눌렀을 때
            }

            override fun onTabUnselected(tab: TabLayout.Tab?) {
                //다른 탭 버튼을 눌러 선택된 탭 버튼이 해제될 때
            }
        })











        //검색 알고리즘
        fun search(text: String) {
            binding.tabs.visibility = View.VISIBLE
            binding.tabs.getTabAt(0)?.select()

            finalList = search_name(text)
            makerList = search_maker(text)


            binding.container.addFrame(finalList)
            binding.container2.addFrameMaker(makerList)
        }





        //검색창 초기 설정
        binding.searchEdit.visibility = View.GONE
        binding.xicon.visibility = View.GONE
        binding.searchText.visibility = View.VISIBLE
        binding.container.removeAllViews()
        binding.container2.removeAllViews()
        binding.container2.visibility = View.GONE
        binding.tabs.visibility = View.INVISIBLE




        
        //검색창
        binding.searchEdit.addTextChangedListener(object : android.text.TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {
                // 텍스트가 변경되기 직전

                finalList.clear()
                makerList.clear()
                binding.container.removeAllViews()
                binding.container2.removeAllViews()


            }

            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                // 텍스트가 변경되는 중 (문자 하나하나 입력될 때마다 호출)
                //Log.d("EditText", "현재 입력: $s")
            }

            override fun afterTextChanged(s: android.text.Editable?) {
                // 텍스트 변경이 완료된 후

                if (!(binding.searchEdit.text.isNullOrBlank())){
                    all_close_quality_btn()
                    all_close_level_btn()
                    all_close_playtime_btn()
                    all_close_from_btn()
                    all_close_genre_btn()
                    choicedata[1] = "0"
                    choicedata[2] = "0"
                    choicedata[3] = "0"
                    choicedata[7] = "0"
                    choicedata[9] = "0"
                }

                if (binding.editBtn.visibility == View.GONE)
                    search(s.toString())

            }
        })





        //검색창 X버튼 클릭
        binding.xiconBtn.setOnClickListener() {
            deleteSearchText()
            all_close_quality_btn()
            all_close_level_btn()
            all_close_playtime_btn()
            all_close_from_btn()
            all_close_genre_btn()
        }






        //검색 버튼 눌렀을 때
        binding.editBtn.setOnClickListener() {
            binding.editBtn.visibility = View.GONE
            binding.searchEdit.visibility = View.VISIBLE
            binding.searchEdit.text.clear()
            requireContext().showKeyboard(binding.searchEdit)
            binding.searchText.visibility = View.INVISIBLE
            binding.xicon.visibility = View.VISIBLE
        }








        // MainActivity의 floating button
        val fab = activity?.findViewById<FloatingActionButton>(R.id.up_btn)

        // 스크롤 리스너 설정
        binding.mainScroll.setOnScrollChangeListener { _, _, scrollY, _, _ ->
            if (scrollY > 500) {
                fab?.show()
            } else {
                fab?.hide()
            }
        }

        // floating button 클릭 리스너
        fab?.setOnClickListener {
            binding.mainScroll.smoothScrollTo(0, 0)
        }










        return root
    }

//    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
//        super.onViewCreated(view, savedInstanceState)
//    }

    override fun onResume() {
        super.onResume()
        // Fragment가 보일 때 스크롤 위치 확인하여 FAB 표시/숨김
        val fab = activity?.findViewById<FloatingActionButton>(R.id.up_btn)
        if (binding.mainScroll.scrollY > 500) {
            fab?.show()
        } else {
            fab?.hide()
        }
    }

    override fun onPause() {
        super.onPause()
        // Fragment가 사라질 때 FAB 숨김
        activity?.findViewById<FloatingActionButton>(R.id.up_btn)?.hide()
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}