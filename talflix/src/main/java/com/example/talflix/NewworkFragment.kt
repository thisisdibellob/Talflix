package com.example.talflix.ui.notifications

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.appcompat.app.AppCompatActivity
import androidx.fragment.app.Fragment
import com.example.talflix.databinding.FragmentNewworkBinding

class NewworkFragment : Fragment() {

    private var _binding: FragmentNewworkBinding? = null

    private val binding get() = _binding!!

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {

        _binding = FragmentNewworkBinding.inflate(inflater, container, false)
        val root: View = binding.root

        //툴바 꺼져
        (activity as? AppCompatActivity)?.supportActionBar?.hide()





        return root
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}