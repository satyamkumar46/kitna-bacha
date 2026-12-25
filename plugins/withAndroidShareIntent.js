const {
  withAndroidManifest,
  withMainActivity,
  withMainApplication,
  withDangerousMod,
} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const SHARE_INTENT_MARKER = 'KITNA_BACHA_SHARE_INTENT';

/**
 * 1. Inject ACTION_SEND & ACTION_SEND_MULTIPLE intent filters into MainActivity.
 */
function withShareIntentManifest(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;
    const application = manifest.application?.[0];
    if (!application || !Array.isArray(application.activity)) {
      return modConfig;
    }

    const mainActivity =
      application.activity.find(
        (act) =>
          act.$?.['android:name'] === '.MainActivity' ||
          act.$?.['android:name']?.endsWith('.MainActivity')
      ) || application.activity[0];

    if (!mainActivity) {
      return modConfig;
    }

    // Ensure singleTask so warm-start shares hit onNewIntent instead of creating duplicate tasks
    mainActivity.$['android:launchMode'] = 'singleTask';

    if (!Array.isArray(mainActivity['intent-filter'])) {
      mainActivity['intent-filter'] = [];
    }

    const existingFilters = mainActivity['intent-filter'];

    const hasAction = (actionName, mimeType) =>
      existingFilters.some((filter) => {
        const actions = filter.action || [];
        const data = filter.data || [];
        return (
          actions.some((a) => a.$?.['android:name'] === actionName) &&
          data.some((d) => d.$?.['android:mimeType'] === mimeType)
        );
      });

    const supportedMimeTypes = ['text/plain', 'image/*', 'application/pdf'];
    const supportedActions = [
      'android.intent.action.SEND',
      'android.intent.action.SEND_MULTIPLE',
    ];

    for (const actionName of supportedActions) {
      const missingMimes = supportedMimeTypes.filter(
        (mime) => !hasAction(actionName, mime)
      );
      if (missingMimes.length > 0) {
        existingFilters.push({
          action: [{ $: { 'android:name': actionName } }],
          category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
          data: missingMimes.map((mime) => ({
            $: { 'android:mimeType': mime },
          })),
        });
      }
    }

    return modConfig;
  });
}

/**
 * 2. Generate Kotlin native files for ShareIntentStore, ShareIntentModule, and ShareIntentPackage.
 */
function withShareIntentKotlinFiles(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const androidPackage =
        modConfig.android?.package || 'com.sksatyam.KitnaBacha';
      const packagePath = androidPackage.replace(/\./g, path.sep);
      const targetDir = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'java',
        packagePath,
        'shareintent'
      );

      fs.mkdirSync(targetDir, { recursive: true });

      const storeKt = `package ${androidPackage}.shareintent

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.webkit.MimeTypeMap
import java.io.File
import java.io.FileOutputStream
import java.util.UUID

data class SharedPayload(
  val action: String,
  val mimeType: String,
  val text: String?,
  val uris: List<String>,
  val receivedAt: Long,
)

object ShareIntentStore {
  private const val CACHE_DIR_NAME = "shared_imports"
  private const val MAX_FILE_BYTES = 25L * 1024L * 1024L // 25 MB safety cap
  private const val DEDUPE_WINDOW_MS = 1500L

  @Volatile
  private var pendingShare: SharedPayload? = null

  @Volatile
  private var listener: ((SharedPayload) -> Boolean)? = null

  @Volatile
  private var jsListenerCount: Int = 0

  @Volatile
  private var lastFingerprint: String? = null

  @Volatile
  private var lastHandledAt: Long = 0L

  fun setListener(cb: ((SharedPayload) -> Boolean)?) {
    listener = cb
  }

  @Synchronized
  fun onJsListenerAdded() {
    jsListenerCount += 1
  }

  @Synchronized
  fun onJsListenerRemoved(count: Int) {
    jsListenerCount = (jsListenerCount - count).coerceAtLeast(0)
  }

  @Synchronized
  fun consumePendingShare(): SharedPayload? {
    val current = pendingShare
    pendingShare = null
    return current
  }

  @Synchronized
  fun clearPendingShare() {
    pendingShare = null
  }

  fun cleanupTempFiles(context: Context): Boolean {
    return try {
      val dir = File(context.cacheDir, CACHE_DIR_NAME)
      if (dir.exists()) {
        dir.deleteRecursively()
      }
      true
    } catch (_: Exception) {
      false
    }
  }

  fun handleIntent(context: Context, intent: Intent?) {
    if (intent == null) return

    // Ignore re-delivered intents when reopening the app from Android Recents
    if ((intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) {
      return
    }

    val rawAction = intent.action ?: return
    val normalizedAction = when (rawAction) {
      Intent.ACTION_SEND -> "SEND"
      Intent.ACTION_SEND_MULTIPLE -> "SEND_MULTIPLE"
      else -> return
    }

    val mimeType = intent.type ?: "*/*"
    val sharedText = extractSharedText(intent)
    val rawUris = extractSharedUris(intent, rawAction)

    // Ignore completely empty intents
    if (sharedText.isNullOrBlank() && rawUris.isEmpty()) {
      return
    }

    val now = System.currentTimeMillis()
    val fingerprint = buildFingerprint(normalizedAction, mimeType, sharedText, rawUris)
    synchronized(this) {
      if (fingerprint == lastFingerprint && (now - lastHandledAt) < DEDUPE_WINDOW_MS) {
        return
      }
      lastFingerprint = fingerprint
      lastHandledAt = now
    }

    // Copy content:// URIs into app cache while temporary read permission is active
    val cachedUris = rawUris.mapNotNull { uri ->
      copyUriToCache(context, uri, mimeType)
    }

    if (sharedText.isNullOrBlank() && cachedUris.isEmpty()) {
      return
    }

    val payload = SharedPayload(
      action = normalizedAction,
      mimeType = mimeType,
      text = sharedText,
      uris = cachedUris,
      receivedAt = now,
    )

    // Clear the intent action so configuration changes do not re-process it
    intent.action = Intent.ACTION_MAIN

    val activeListener = listener
    val delivered = if (activeListener != null && jsListenerCount > 0) {
      activeListener.invoke(payload)
    } else {
      false
    }

    if (!delivered) {
      synchronized(this) {
        pendingShare = payload
      }
    }
  }

  private fun extractSharedText(intent: Intent): String? {
    val extraText = intent.getStringExtra(Intent.EXTRA_TEXT)?.trim()
    if (!extraText.isNullOrEmpty()) return extraText

    val clipData = intent.clipData
    if (clipData != null && clipData.itemCount > 0) {
      val clipText = clipData.getItemAt(0)?.text?.toString()?.trim()
      if (!clipText.isNullOrEmpty()) return clipText
    }

    val subject = intent.getStringExtra(Intent.EXTRA_SUBJECT)?.trim()
    if (!subject.isNullOrEmpty()) return subject

    return null
  }

  private fun extractSharedUris(intent: Intent, action: String): List<Uri> {
    val uris = LinkedHashSet<Uri>()

    if (action == Intent.ACTION_SEND) {
      val streamUri: Uri? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
      } else {
        @Suppress("DEPRECATION")
        intent.getParcelableExtra(Intent.EXTRA_STREAM)
      }
      if (streamUri != null) {
        uris.add(streamUri)
      }
    } else if (action == Intent.ACTION_SEND_MULTIPLE) {
      val streamUris: ArrayList<Uri>? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri::class.java)
      } else {
        @Suppress("DEPRECATION")
        intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM)
      }
      if (streamUris != null) {
        uris.addAll(streamUris)
      }
    }

    val clipData = intent.clipData
    if (clipData != null) {
      for (i in 0 until clipData.itemCount) {
        val uri = clipData.getItemAt(i)?.uri
        if (uri != null) {
          uris.add(uri)
        }
      }
    }

    return uris.toList()
  }

  private fun copyUriToCache(context: Context, uri: Uri, fallbackMime: String): String? {
    return try {
      val resolver = context.contentResolver
      val resolvedMime = resolver.getType(uri) ?: fallbackMime
      val extension = MimeTypeMap.getSingleton()
        .getExtensionFromMimeType(resolvedMime)
        ?.takeIf { it.isNotBlank() }
        ?: when {
          resolvedMime.contains("pdf", ignoreCase = true) -> "pdf"
          resolvedMime.contains("png", ignoreCase = true) -> "png"
          resolvedMime.contains("jpeg", ignoreCase = true) || resolvedMime.contains("jpg", ignoreCase = true) -> "jpg"
          resolvedMime.contains("webp", ignoreCase = true) -> "webp"
          else -> "bin"
        }

      val cacheDir = File(context.cacheDir, CACHE_DIR_NAME)
      if (!cacheDir.exists()) {
        cacheDir.mkdirs()
      }

      val destFile = File(cacheDir, "share_\${UUID.randomUUID()}.\$extension")
      resolver.openInputStream(uri)?.use { input ->
        FileOutputStream(destFile).use { output ->
          val buffer = ByteArray(8192)
          var totalBytes = 0L
          var read: Int
          while (input.read(buffer).also { read = it } != -1) {
            totalBytes += read
            if (totalBytes > MAX_FILE_BYTES) {
              destFile.delete()
              return null
            }
            output.write(buffer, 0, read)
          }
        }
      } ?: return null

      Uri.fromFile(destFile).toString()
    } catch (_: SecurityException) {
      null
    } catch (_: Exception) {
      null
    }
  }

  private fun buildFingerprint(
    action: String,
    mimeType: String,
    text: String?,
    uris: List<Uri>,
  ): String {
    return listOf(
      action,
      mimeType,
      text?.hashCode()?.toString() ?: "",
      uris.joinToString("|") { it.toString() },
    ).joinToString("::")
  }
}
`;

      const moduleKt = `package ${androidPackage}.shareintent

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule

class ShareIntentModule(
  private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  companion object {
    const val MODULE_NAME = "ShareIntentModule"
    const val EVENT_NAME = "onShareIntentReceived"
  }

  override fun getName(): String = MODULE_NAME

  override fun initialize() {
    super.initialize()
    ShareIntentStore.setListener { payload ->
      emitShareEvent(payload)
    }
  }

  override fun invalidate() {
    ShareIntentStore.setListener(null)
    super.invalidate()
  }

  @ReactMethod
  fun getInitialShare(promise: Promise) {
    try {
      val payload = ShareIntentStore.consumePendingShare()
      if (payload == null) {
        promise.resolve(null)
      } else {
        promise.resolve(toWritableMap(payload))
      }
    } catch (e: Exception) {
      promise.reject("SHARE_INTENT_ERROR", "Unable to read shared content", e)
    }
  }

  @ReactMethod
  fun clearPendingShare() {
    ShareIntentStore.clearPendingShare()
  }

  @ReactMethod
  fun cleanupTempFiles(promise: Promise) {
    try {
      val cleaned = ShareIntentStore.cleanupTempFiles(reactContext)
      promise.resolve(cleaned)
    } catch (e: Exception) {
      promise.reject("SHARE_CLEANUP_ERROR", "Unable to clean temporary shared files", e)
    }
  }

  @ReactMethod
  fun addListener(eventName: String) {
    if (eventName == EVENT_NAME) {
      ShareIntentStore.onJsListenerAdded()
    }
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    ShareIntentStore.onJsListenerRemoved(count)
  }

  private fun emitShareEvent(payload: SharedPayload): Boolean {
    if (!reactContext.hasActiveReactInstance()) {
      return false
    }
    return try {
      reactContext
        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
        .emit(EVENT_NAME, toWritableMap(payload))
      true
    } catch (_: Exception) {
      false
    }
  }

  private fun toWritableMap(payload: SharedPayload): WritableMap {
    val map = Arguments.createMap()
    map.putString("action", payload.action)
    map.putString("mimeType", payload.mimeType)
    if (payload.text != null) {
      map.putString("text", payload.text)
    }
    if (payload.uris.isNotEmpty()) {
      val uriArray = Arguments.createArray()
      for (uri in payload.uris) {
        uriArray.pushString(uri)
      }
      map.putArray("uris", uriArray)
    }
    map.putDouble("receivedAt", payload.receivedAt.toDouble())
    return map
  }
}
`;

      const packageKt = `package ${androidPackage}.shareintent

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class ShareIntentPackage : ReactPackage {
  override fun createNativeModules(
    reactContext: ReactApplicationContext,
  ): List<NativeModule> = listOf(ShareIntentModule(reactContext))

  override fun createViewManagers(
    reactContext: ReactApplicationContext,
  ): List<ViewManager<*, *>> = emptyList()
}
`;

      fs.writeFileSync(path.join(targetDir, 'ShareIntentStore.kt'), storeKt, 'utf8');
      fs.writeFileSync(path.join(targetDir, 'ShareIntentModule.kt'), moduleKt, 'utf8');
      fs.writeFileSync(path.join(targetDir, 'ShareIntentPackage.kt'), packageKt, 'utf8');

      return modConfig;
    },
  ]);
}

/**
 * 3. Wire MainActivity.kt (onCreate + onNewIntent) to forward incoming share intents.
 */
function withShareIntentMainActivity(config) {
  return withMainActivity(config, (modConfig) => {
    const androidPackage =
      modConfig.android?.package || 'com.sksatyam.KitnaBacha';
    let contents = modConfig.modResults.contents;

    if (!contents.includes('import android.content.Intent')) {
      contents = contents.replace(
        'import android.os.Bundle',
        'import android.content.Intent\nimport android.os.Bundle'
      );
    }

    const storeImport = `import ${androidPackage}.shareintent.ShareIntentStore`;
    if (!contents.includes(storeImport)) {
      contents = contents.replace(
        'import android.os.Bundle',
        `import android.os.Bundle\n${storeImport}`
      );
    }

    if (!contents.includes(SHARE_INTENT_MARKER)) {
      contents = contents.replace(
        'super.onCreate(null)',
        `super.onCreate(null)\n    // ${SHARE_INTENT_MARKER}\n    ShareIntentStore.handleIntent(this, intent)`
      );
    }

    if (!contents.includes('override fun onNewIntent(')) {
      contents = contents.replace(
        'override fun getMainComponentName(): String = "main"',
        `override fun onNewIntent(intent: Intent) {\n    super.onNewIntent(intent)\n    setIntent(intent)\n    ShareIntentStore.handleIntent(this, intent)\n  }\n\n  override fun getMainComponentName(): String = "main"`
      );
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });
}

/**
 * 4. Register ShareIntentPackage in MainApplication.kt.
 */
function withShareIntentMainApplication(config) {
  return withMainApplication(config, (modConfig) => {
    const androidPackage =
      modConfig.android?.package || 'com.sksatyam.KitnaBacha';
    let contents = modConfig.modResults.contents;

    const pkgImport = `import ${androidPackage}.shareintent.ShareIntentPackage`;
    if (!contents.includes(pkgImport)) {
      contents = contents.replace(
        'import com.facebook.react.PackageList',
        `import com.facebook.react.PackageList\n${pkgImport}`
      );
    }

    if (!contents.includes('add(ShareIntentPackage())')) {
      contents = contents.replace(
        'PackageList(this).packages.apply {',
        'PackageList(this).packages.apply {\n          add(ShareIntentPackage())'
      );
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });
}

function withAndroidShareIntent(config) {
  config = withShareIntentManifest(config);
  config = withShareIntentKotlinFiles(config);
  config = withShareIntentMainActivity(config);
  config = withShareIntentMainApplication(config);
  return config;
}

module.exports = withAndroidShareIntent;
