package com.thisisdebellob.talflix

import android.app.Activity
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.DocumentsContract
import com.facebook.react.bridge.*
import java.io.File
import java.util.concurrent.Executors

/** Access is confined to the user-selected Download/Talflix directory. */
class TalflixMapFilesModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {
  private val executor = Executors.newSingleThreadExecutor()
  private val preferences = context.getSharedPreferences("talflix-map-files", Context.MODE_PRIVATE)
  private var accessPromise: Promise? = null

  private data class MapFile(val uri: Uri, val name: String, val size: Long, val modified: Long)

  init {
    context.addActivityEventListener(object : BaseActivityEventListener() {
      override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode != FOLDER_REQUEST) return
        val promise = accessPromise ?: return
        accessPromise = null
        val uri = data?.data
        if (resultCode != Activity.RESULT_OK || uri == null) {
          promise.reject("FOLDER_ACCESS_CANCELLED", "다운로드 목록을 보려면 Download/Talflix 폴더 접근을 허용해 주세요.")
          return
        }
        try {
          require(uri.authority == "com.android.externalstorage.documents" &&
            DocumentsContract.getTreeDocumentId(uri) == FOLDER_ID) {
            "Download/Talflix 폴더를 선택해 주세요."
          }
          val flags = data.flags and (Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
          context.contentResolver.takePersistableUriPermission(uri, flags)
          preferences.edit().putString("tree", uri.toString()).apply()
          requireTree()
          promise.resolve(null)
        } catch (error: Exception) {
          promise.reject("FOLDER_ACCESS_REQUIRED", error.message, error)
        }
      }
    })
  }

  override fun getName() = "TalflixMapFiles"

  private fun requireTree(): Uri {
    val uri = preferences.getString("tree", null)?.let(Uri::parse)
      ?: throw SecurityException("Download/Talflix 폴더 접근을 허용해 주세요.")
    check(context.contentResolver.persistedUriPermissions.any {
      it.uri == uri && it.isReadPermission && it.isWritePermission
    }) { "Download/Talflix 폴더 접근을 다시 허용해 주세요." }
    return uri
  }

  @ReactMethod
  fun hasFolderAccess(promise: Promise) {
    promise.resolve(try { requireTree(); true } catch (_: Exception) { false })
  }

  /** Opens the folder picker; only called from an explicit user action. */
  @ReactMethod
  fun requestFolderAccess(promise: Promise) {
    try {
      requireTree()
      promise.resolve(null)
      return
    } catch (_: Exception) { /* Not granted yet: open the picker. */ }
    val activity = context.currentActivity
    if (activity == null || accessPromise != null) {
      promise.reject("FOLDER_ACCESS_BUSY", "폴더 선택창을 열 수 없습니다. 잠시 후 다시 시도해 주세요.")
      return
    }
    try {
      File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "Talflix").mkdirs()
      val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
          Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION or Intent.FLAG_GRANT_PREFIX_URI_PERMISSION)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          putExtra(DocumentsContract.EXTRA_INITIAL_URI,
            DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", FOLDER_ID))
        }
      }
      accessPromise = promise
      activity.startActivityForResult(intent, FOLDER_REQUEST)
    } catch (error: Exception) {
      accessPromise = null
      promise.reject("FOLDER_ACCESS_REQUIRED", "폴더 선택창을 열 수 없습니다.", error)
    }
  }

  private fun pendingNames(): Set<String> {
    val manager = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
    val names = mutableSetOf<String>()
    val failedIds = mutableMapOf<String, Long>()
    val successIds = mutableMapOf<String, Long>()
    manager.query(DownloadManager.Query().setFilterByStatus(
      DownloadManager.STATUS_PENDING or DownloadManager.STATUS_RUNNING or DownloadManager.STATUS_PAUSED or DownloadManager.STATUS_FAILED or
        DownloadManager.STATUS_SUCCESSFUL
    ))?.use { cursor ->
      val id = cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_ID)
      val title = cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TITLE)
      val status = cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS)
      val reason = cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON)
      val location = cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_LOCAL_URI)
      val directory = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "Talflix")
      while (cursor.moveToNext()) {
        // A repeated download can fail because the complete file already exists.
        if (cursor.getInt(status) == DownloadManager.STATUS_FAILED &&
          cursor.getInt(reason) == DownloadManager.ERROR_FILE_ALREADY_EXISTS) continue
        val path = cursor.getString(location)?.let(Uri::parse)?.path
        if (path != null && File(path).parentFile != directory) continue
        val name = cursor.getString(title)
        val downloadId = cursor.getLong(id)
        when (cursor.getInt(status)) {
          DownloadManager.STATUS_FAILED ->
            failedIds[name] = maxOf(failedIds[name] ?: downloadId, downloadId)
          DownloadManager.STATUS_SUCCESSFUL ->
            successIds[name] = maxOf(successIds[name] ?: downloadId, downloadId)
          else -> names.add(name)
        }
      }
    }
    // 실패한 뒤 다시 받아 성공했다면 예전 실패 기록 때문에 파일을 숨기지 않는다.
    failedIds.forEach { (name, failedId) ->
      val successId = successIds[name]
      if (successId == null || successId < failedId) names.add(name)
    }
    return names
  }

  private fun files(): List<MapFile> {
    val tree = requireTree()
    val pending = pendingNames()
    val children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, FOLDER_ID)
    val columns = arrayOf(DocumentsContract.Document.COLUMN_DOCUMENT_ID,
      DocumentsContract.Document.COLUMN_DISPLAY_NAME, DocumentsContract.Document.COLUMN_MIME_TYPE,
      DocumentsContract.Document.COLUMN_SIZE, DocumentsContract.Document.COLUMN_LAST_MODIFIED)
    val result = mutableListOf<MapFile>()
    val cursor = context.contentResolver.query(children, columns, null, null, null)
      ?: throw IllegalStateException("다운로드 폴더를 읽을 수 없습니다.")
    cursor.use {
      while (it.moveToNext()) {
        val name = it.getString(1)
        if (it.getString(2) == DocumentsContract.Document.MIME_TYPE_DIR ||
          !name.endsWith(".mcworld", ignoreCase = true) || name in pending) continue
        val size = it.getLong(3)
        if (size <= 0) continue
        result.add(MapFile(DocumentsContract.buildDocumentUriUsingTree(tree, it.getString(0)),
          name, size, it.getLong(4)))
      }
    }
    return result
  }

  @ReactMethod
  fun listMapFiles(promise: Promise) {
    executor.execute {
      try {
        val array = Arguments.createArray()
        files().forEach { file ->
          array.pushMap(Arguments.createMap().apply {
            putString("uri", file.uri.toString())
            putString("fileName", file.name)
            putDouble("size", file.size.toDouble())
            putDouble("modifiedAt", file.modified.toDouble())
          })
        }
        promise.resolve(array)
      } catch (error: Exception) {
        promise.reject("MAP_FILES_UNAVAILABLE", error.message, error)
      }
    }
  }

  @ReactMethod
  fun deleteMapFile(uri: String, size: Double, modifiedAt: Double, promise: Promise) {
    executor.execute {
      try {
        val file = files().find { it.uri.toString() == uri }
        if (file == null || file.size.toDouble() != size || file.modified.toDouble() != modifiedAt) {
          promise.resolve(false)
        } else {
          check(DocumentsContract.deleteDocument(context.contentResolver, file.uri)) {
            "맵 파일을 삭제하지 못했습니다."
          }
          promise.resolve(true)
        }
      } catch (error: Exception) {
        promise.reject("MAP_DELETE_FAILED", error.message, error)
      }
    }
  }

  @ReactMethod
  fun openMapFile(uri: String, promise: Promise) {
    executor.execute {
      try {
        val file = files().find { it.uri.toString() == uri }
          ?: throw IllegalStateException("파일이 삭제되었거나 이동되었습니다. 목록을 새로고침해 주세요.")
        val intent = Intent(Intent.ACTION_VIEW).apply {
          setDataAndType(file.uri, "application/octet-stream")
          setPackage("com.mojang.minecraftpe")
          clipData = ClipData.newRawUri(file.name, file.uri)
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        promise.resolve(null)
      } catch (error: ActivityNotFoundException) {
        promise.reject("MINECRAFT_UNAVAILABLE", "Minecraft가 설치되어 있는지 확인해 주세요. 이 파일을 열 수 있는 Minecraft 앱이 없습니다.", error)
      } catch (error: Exception) {
        promise.reject("MAP_OPEN_FAILED", error.message, error)
      }
    }
  }

  override fun invalidate() {
    executor.shutdown()
    super.invalidate()
  }

  companion object {
    private const val FOLDER_ID = "primary:Download/Talflix"
    private const val FOLDER_REQUEST = 7341
  }
}
