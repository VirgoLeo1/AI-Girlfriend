package com.aigirlfriend.app;

import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebSettings;
import android.webkit.JavascriptInterface;
import com.getcapacitor.BridgeActivity;
import org.json.JSONObject;
import org.json.JSONArray;
import java.net.*;
import java.io.*;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onStart() {
        super.onStart();
        runOnUiThread(() -> {
            try {
                WebView webView = getBridge().getWebView();
                WebSettings settings = webView.getSettings();
                settings.setAllowUniversalAccessFromFileURLs(true);
                settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
                settings.setJavaScriptEnabled(true);
                // Add native interface
                webView.addJavascriptInterface(new NativeApi(this), "NativeApi");
            } catch (Exception e) {}
        });
    }

    // Native HTTP interface callable from JavaScript
    public static class NativeApi {
        private MainActivity activity;

        public NativeApi(MainActivity activity) {
            this.activity = activity;
        }

        @JavascriptInterface
        public String post(String url, String jsonBody, String authorization) {
            try {
                URL urlObj = new URL(url);
                HttpURLConnection conn = (HttpURLConnection) urlObj.openConnection();
                conn.setRequestMethod("POST");
                conn.setConnectTimeout(30000);
                conn.setReadTimeout(60000);
                conn.setDoOutput(true);
                conn.setDoInput(true);
                conn.setRequestProperty("Content-Type", "application/json");
                if (authorization != null && !authorization.isEmpty()) {
                    conn.setRequestProperty("Authorization", authorization);
                }

                // Write body
                byte[] bodyBytes = jsonBody.getBytes("UTF-8");
                conn.getOutputStream().write(bodyBytes);

                // Read response
                int status = conn.getResponseCode();
                InputStream is = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
                BufferedReader br = new BufferedReader(new InputStreamReader(is, "UTF-8"));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = br.readLine()) != null) {
                    sb.append(line);
                }
                br.close();

                // Return status + body as JSON
                JSONObject result = new JSONObject();
                result.put("status", status);
                result.put("data", sb.toString());
                return result.toString();
            } catch (Exception e) {
                try {
                    JSONObject err = new JSONObject();
                    err.put("status", 0);
                    err.put("error", e.getMessage());
                    return err.toString();
                } catch (Exception ex) {
                    return "{\"status\":0,\"error\":\"" + e.getMessage() + "\"}";
                }
            }
        }
    }
}
