package com.example.talflix.ui.notifications

import android.content.Intent
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.appcompat.app.AppCompatActivity
import androidx.fragment.app.Fragment
import com.example.talflix.AppPreferencesGson
import com.example.talflix.MyList
import com.example.talflix.R
import com.example.talflix.Setting
import com.example.talflix.addFrameDummy
import com.example.talflix.addFrameMini
import com.example.talflix.addFramePlus
import com.example.talflix.codeToIndex
import com.example.talflix.convertDpToPx
import com.example.talflix.databinding.FragmentUserBinding
import com.example.talflix.isGaro
import com.example.talflix.likeList
import com.example.talflix.loadMyData
import com.example.talflix.zzimList


class UserFragment : Fragment() {

    private var _binding: FragmentUserBinding? = null
    private val binding get() = _binding!!

    private var finalList = mutableListOf<Int>()



    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {

        _binding = FragmentUserBinding.inflate(inflater, container, false)
        val root: View = binding.root

        //툴바 꺼져
        (activity as? AppCompatActivity)?.supportActionBar?.hide()


        // 가로 모드일 때
        if (requireContext().isGaro) {
            binding.voidSpace.layoutParams.height = convertDpToPx(requireContext(), 100f)
        }


        // 설정 버튼 눌렀을 때
        binding.settingBtn.setOnClickListener {
            val intent_setting = Intent(requireContext(), Setting::class.java)
            startActivity(intent_setting)
        }





        //프로필 설정
        if( loadMyData(requireContext(), "profile_img", "0") == "0" ) {
            binding.realProfileImg.setImageResource(R.color.tool)
        } else if (loadMyData(requireContext(), "profile_img", "0") == "1") {
            binding.realProfileImg.setImageResource(R.drawable.profile_1)
        } else if (loadMyData(requireContext(), "profile_img", "0") == "2") {
            binding.realProfileImg.setImageResource(R.drawable.profile_2)
        } else if (loadMyData(requireContext(), "profile_img", "0") == "3") {
            binding.realProfileImg.setImageResource(R.drawable.profile_3)
        } else if (loadMyData(requireContext(), "profile_img", "0") == "4") {
            binding.realProfileImg.setImageResource(R.drawable.profile_4)
        }

        binding.realProfileName.text = loadMyData(requireContext(), "profile_name", "유저1730501")















        // 찜, 좋아요 리스트 프레임 생성
        zzimList = AppPreferencesGson.loadIntList(requireContext(), "zzimList_key")
        likeList = AppPreferencesGson.loadIntList(requireContext(), "likeList_key")

        if (zzimList != null) {

            binding.containerZzim.removeAllViews()
            binding.containerLike.removeAllViews()
            finalList.clear()


            for (j in zzimList.size-1 downTo  0) {
                finalList.add( codeToIndex(zzimList[j]) )
            }

            if (zzimList.size > 10) {
                finalList = finalList.take(10).toMutableList()
                binding.containerZzim.addFrameDummy()
                binding.containerZzim.addFrameMini(finalList)
                binding.containerZzim.addFramePlus("zzim")
                binding.containerZzim.addFrameDummy()
            } else if (zzimList.size > 0 || zzimList.size <= 5 ) {
                binding.containerZzim.addFrameDummy()
                binding.containerZzim.addFrameMini(finalList)
                binding.containerZzim.addFrameDummy()
            }

            finalList.clear()

            for (j in likeList.size-1 downTo  0) {
                finalList.add( codeToIndex(likeList[j]) )
            }

            if (likeList.size > 10) {
                finalList = finalList.take(10).toMutableList()
                binding.containerLike.addFrameDummy()
                binding.containerLike.addFrameMini(finalList)
                binding.containerLike.addFramePlus("like")
                binding.containerLike.addFrameDummy()
            } else if (likeList.size > 0 || likeList.size <= 5 ) {
                binding.containerLike.addFrameDummy()
                binding.containerLike.addFrameMini(finalList)
                binding.containerLike.addFrameDummy()
            }


        }






        // 리스트 오른쪽위 화살표 눌렀을 때
        binding.zzimBtn.setOnClickListener() {
            val intent = Intent(requireContext(), MyList::class.java)
            intent.putExtra("리스트", "찜"); startActivity(intent)
        }
        binding.likeBtn.setOnClickListener() {
            val intent = Intent(requireContext(), MyList::class.java)
            intent.putExtra("리스트", "좋아요"); startActivity(intent)
        }



















        return root
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}