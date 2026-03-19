package com.aigirlfriend.app.plugins;

import android.util.Log;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Iterator;

@CapacitorPlugin(name = "NativeHttp")
public class NativeHttpPlugin extends Plugin {
    private static final String TAG = "NativeHttp";

    @PluginMethod()
    public void post(PluginCall call) {
        String url = call.getString("url", "");
        String body = call.getString("body", "");
        JSObject headers = call.getObject("headers", new JSObject());

        Log.d(TAG, "POST request to: " + url);
        Log.d(TAG, "Headers: " + headers.toString());
        Log.d(TAG, "Body length: " + (body != null ? body.length() : 0));

        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                URL urlObj = new URL(url);
                conn = (HttpURLConnection) urlObj.openConnection();
                conn.setRequestMethod("POST");
                conn.setConnectTimeout(30000);
                conn.setReadTimeout(60000);
                conn.setDoInput(true);
                conn.setDoOutput(true);
                conn.setInstanceFollowRedirects(true);

                // Set headers from JS
                Iterator<String> keys = headers.keys();
                while (keys.hasNext()) {
                    String key = keys.next();
                    String val = headers.getString(key);
                    conn.setRequestProperty(key, val);
                    Log.d(TAG, "Header: " + key + " = " + (key.equalsIgnoreCase("authorization") ? "***" : val));
                }

                // Write body
                OutputStream os = conn.getOutputStream();
                os.write(body.getBytes("UTF-8"));
                os.flush();
                os.close();

                // Read response
                int status = conn.getResponseCode();
                Log.d(TAG, "Response status: " + status);

                InputStream is;
                try {
                    is = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
                } catch (Exception e) {
                    is = conn.getInputStream();
                }

                if (is == null) {
                    Log.e(TAG, "Response stream is null for status: " + status);
                    call.reject("Response stream is null, status: " + status);
                    return;
                }

                BufferedReader br = new BufferedReader(new InputStreamReader(is, "UTF-8"));
                StringBuilder response = new StringBuilder();
                String line;
                while ((line = br.readLine()) != null) {
                    response.append(line);
                }
                br.close();

                String respStr = response.toString();
                Log.d(TAG, "Response length: " + respStr.length());
                Log.d(TAG, "Response preview: " + (respStr.length() > 500 ? respStr.substring(0, 500) : respStr));

                JSObject result = new JSObject();
                result.put("status", status);
                result.put("data", respStr);

                // Resolve on UI thread to ensure Capacitor delivers it properly
                getActivity().runOnUiThread(() -> call.resolve(result));

            } catch (Exception e) {
                Log.e(TAG, "HTTP error: " + e.getClass().getSimpleName() + " - " + e.getMessage(), e);
                String errMsg = "HTTP error: " + e.getClass().getSimpleName() + " - " + e.getMessage();
                getActivity().runOnUiThread(() -> call.reject(errMsg));
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        }).start();
    }
}
