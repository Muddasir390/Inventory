package com.inventory

import com.facebook.react.ReactApplication
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil

/**
 * Reloads the React app in place. Used after switching between English (LTR) and Urdu (RTL):
 * Android only applies a new layout direction when React starts, so without this the user
 * would have to close and reopen the app.
 */
class AppRestartModule(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  override fun getName() = "AppRestart"

  @ReactMethod
  fun restart() {
    val app = ctx.applicationContext as? ReactApplication ?: return
    UiThreadUtil.runOnUiThread { app.reactHost?.reload("layout direction changed") }
  }
}
