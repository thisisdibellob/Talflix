package com.thisisdebellob.talflix

import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import android.os.Environment
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File

class TalflixDownloadModule(
  reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  @ReactMethod
  fun downloadFile(url: String, fileName: String, promise: Promise) {
    try {
      val uri = Uri.parse(url)
      if (uri.scheme != "https") {
        promise.reject("INVALID_DOWNLOAD_URL", "HTTPS 다운로드 URL만 지원합니다.")
        return
      }

      val safeFileName = sanitizeFileName(fileName)
      if (safeFileName.isBlank()) {
        promise.reject("INVALID_FILE_NAME", "다운로드 파일명이 올바르지 않습니다.")
        return
      }

      val request = DownloadManager.Request(uri)
        .setTitle(safeFileName)
        .setDescription("Talflix 맵을 다운로드하는 중입니다.")
        .setMimeType("application/octet-stream")
        .setAllowedOverMetered(true)
        .setAllowedOverRoaming(true)
        .setNotificationVisibility(
          DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED,
        )
        .setDestinationInExternalPublicDir(
          Environment.DIRECTORY_DOWNLOADS,
          "$DOWNLOAD_DIRECTORY/$safeFileName",
        )

      val downloadManager =
        reactApplicationContext.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
      val downloadId = downloadManager.enqueue(request)

      promise.resolve(downloadId.toDouble())
    } catch (error: Exception) {
      promise.reject("DOWNLOAD_ENQUEUE_FAILED", "다운로드를 시작하지 못했습니다.", error)
    }
  }

  /** 상태와 받은 용량. 목록에 없으면 사용자가 알림에서 취소한 다운로드로 본다. */
  @ReactMethod
  fun getDownloadStatus(downloadId: Double, promise: Promise) {
    try {
      val downloadManager =
        reactApplicationContext.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
      val query = DownloadManager.Query().setFilterById(downloadId.toLong())
      val result = Arguments.createMap()
      val cursor = downloadManager.query(query)
        ?: throw IllegalStateException("다운로드 상태를 읽을 수 없습니다.")
      cursor.use {
        if (!it.moveToFirst()) {
          result.putString("status", "cancelled")
          result.putDouble("received", 0.0)
          result.putDouble("total", -1.0)
          return@use
        }
        val reason = it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON))
        val status = when (it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))) {
          DownloadManager.STATUS_SUCCESSFUL -> "success"
          DownloadManager.STATUS_FAILED ->
            // 같은 파일이 이미 있으면 받은 것으로 처리한다.
            if (reason == DownloadManager.ERROR_FILE_ALREADY_EXISTS) "success" else "failed"
          // 네트워크 연결이나 재시도를 기다리는 중이다.
          DownloadManager.STATUS_PAUSED -> "paused"
          else -> "running"
        }
        result.putString("status", status)
        result.putDouble(
          "received",
          it.getLong(
            it.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR),
          ).toDouble(),
        )
        // 전체 크기를 아직 모르면 -1이다.
        result.putDouble(
          "total",
          it.getLong(
            it.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES),
          ).toDouble(),
        )
      }
      promise.resolve(result)
    } catch (error: Exception) {
      promise.reject("DOWNLOAD_STATUS_UNAVAILABLE", "다운로드 상태를 확인하지 못했습니다.", error)
    }
  }

  private fun sanitizeFileName(fileName: String): String =
    File(fileName).name
      .replace(Regex("[\\\\/:*?\"<>|]"), "_")
      .trim()

  companion object {
    private const val NAME = "TalflixDownload"
    private const val DOWNLOAD_DIRECTORY = "Talflix"
  }
}
