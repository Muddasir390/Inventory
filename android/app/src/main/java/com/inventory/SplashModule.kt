package com.inventory

import android.os.SystemClock
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil

/** Splash handoff between the native launch screen and the animated JS splash. */
class SplashModule(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  override fun getName() = "SplashScreen"

  /** JS splash is mounted: the system splash may go. */
  @ReactMethod
  fun hide() {
    ready = true
  }

  /** JS splash has finished: swap the splash-look window background for the plain app colour. */
  @ReactMethod
  fun finish() {
    val activity = ctx.currentActivity ?: return
    UiThreadUtil.runOnUiThread {
      activity.window.setBackgroundDrawableResource(R.color.app_background)
    }
  }

  companion object {
    // Safety net: never hold the splash longer than this, even if JS fails to load.
    private const val MAX_WAIT_MS = 6000L

    @Volatile private var ready = false
    @Volatile private var shownAt = 0L

    fun reset() {
      ready = false
      shownAt = SystemClock.uptimeMillis()
    }

    fun isReady() = ready || SystemClock.uptimeMillis() - shownAt > MAX_WAIT_MS
  }
}
