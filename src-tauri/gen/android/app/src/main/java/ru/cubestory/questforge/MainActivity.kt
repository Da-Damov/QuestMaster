package ru.cubestory.questforge

import android.os.Bundle
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge

class MainActivity : TauriActivity() {
  override val handleBackNavigation: Boolean = false

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
  }

  override fun setWebView(webView: RustWebView) {
    super.setWebView(webView)
    onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
      override fun handleOnBackPressed() {
        val wv = webView as? WebView ?: return
        if (wv.canGoBack()) {
          wv.goBack()
        } else {
          wv.evaluateJavascript("window.__QF_ANDROID_BACK__&&window.__QF_ANDROID_BACK__()", null)
        }
      }
    })
  }
}
