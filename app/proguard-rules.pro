# Project-specific R8 rules.
# Keep only members that are explicitly exposed to WebView JavaScript.
# The app currently does not register addJavascriptInterface(), but this narrow
# rule is safe if a future bridge is added without disabling package shrink/obfuscation.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
