package id.edutest.student;

import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.webkit.CookieManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "ExamSecurity")
public class ExamSecurityPlugin extends Plugin {
    private static final long BACKGROUND_REPORT_DELAY_MS = 5_000L;
    private static final String TAG = "ExamSecurity";

    private final Handler lifecycleHandler = new Handler(Looper.getMainLooper());
    private volatile boolean appPaused;
    private boolean reportStartedForPause;

    private final Runnable delayedBackgroundReport = () -> {
        if (!appPaused || reportStartedForPause) return;
        reportStartedForPause = true;
        reportBackgroundViolation();
    };

    @PluginMethod
    public void getState(PluginCall call) {
        JSObject result = new JSObject();
        result.put("inMultiWindow", isInMultiWindowMode());
        call.resolve(result);
    }

    public boolean isInMultiWindowMode() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && getActivity().isInMultiWindowMode();
    }

    public void publishMultiWindowChanged(boolean active) {
        JSObject data = new JSObject();
        data.put("active", active);
        notifyListeners("multiWindowChanged", data, true);
    }

    @Override
    protected void handleOnResume() {
        appPaused = false;
        reportStartedForPause = false;
        lifecycleHandler.removeCallbacks(delayedBackgroundReport);
        publishMultiWindowChanged(isInMultiWindowMode());
        JSObject data = new JSObject();
        data.put("at", System.currentTimeMillis());
        notifyListeners("appResumed", data);
    }

    @Override
    protected void handleOnPause() {
        appPaused = true;
        reportStartedForPause = false;
        lifecycleHandler.removeCallbacks(delayedBackgroundReport);
        lifecycleHandler.postDelayed(delayedBackgroundReport, BACKGROUND_REPORT_DELAY_MS);
        JSObject data = new JSObject();
        data.put("at", System.currentTimeMillis());
        notifyListeners("appPaused", data);
    }

    private void reportBackgroundViolation() {
        if (getBridge() == null) return;
        String serverUrl = getBridge().getServerUrl();
        if (serverUrl == null || !serverUrl.startsWith("https://")) return;

        new Thread(() -> {
            HttpURLConnection connection = null;
            try {
                String cookie = CookieManager.getInstance().getCookie(serverUrl);
                if (cookie == null || cookie.isEmpty()) return;

                URL baseUrl = new URL(serverUrl);
                URL endpoint = new URL(baseUrl.getProtocol(), baseUrl.getHost(), baseUrl.getPort(), "/api/student/exam-violations");
                connection = (HttpURLConnection) endpoint.openConnection();
                connection.setRequestMethod("POST");
                connection.setInstanceFollowRedirects(false);
                connection.setConnectTimeout(4_000);
                connection.setReadTimeout(4_000);
                connection.setDoOutput(true);
                connection.setRequestProperty("Cookie", cookie);
                connection.setRequestProperty("Origin", baseUrl.getProtocol() + "://" + baseUrl.getAuthority());
                connection.setRequestProperty("Accept", "application/json");
                connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");

                byte[] body = "{\"reason\":\"APP_BACKGROUND\"}".getBytes(StandardCharsets.UTF_8);
                try (OutputStream output = connection.getOutputStream()) {
                    output.write(body);
                }

                int status = connection.getResponseCode();
                if (status != HttpURLConnection.HTTP_ACCEPTED && status != HttpURLConnection.HTTP_OK) {
                    Log.w(TAG, "Background violation report returned HTTP " + status);
                }
            } catch (Exception error) {
                Log.w(TAG, "Could not report background violation; heartbeat fallback remains active.", error);
            } finally {
                if (connection != null) connection.disconnect();
            }
        }, "edutest-background-report").start();
    }
}
