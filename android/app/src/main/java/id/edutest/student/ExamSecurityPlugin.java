package id.edutest.student;

import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.util.Log;
import android.webkit.CookieManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.integrity.IntegrityManagerFactory;
import com.google.android.play.core.integrity.StandardIntegrityManager;
import com.google.android.play.core.integrity.StandardIntegrityManager.PrepareIntegrityTokenRequest;
import com.google.android.play.core.integrity.StandardIntegrityManager.StandardIntegrityTokenProvider;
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
    private volatile StandardIntegrityTokenProvider integrityTokenProvider;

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

    @PluginMethod
    public void getIntegrityToken(PluginCall call) {
        String requestHash = call.getString("requestHash", "");
        if (requestHash.isEmpty() || requestHash.getBytes(StandardCharsets.UTF_8).length > 500) {
            call.reject("Hash permintaan Play Integrity tidak valid.");
            return;
        }

        final long cloudProjectNumber;
        try {
            ApplicationInfo applicationInfo = getContext().getPackageManager().getApplicationInfo(
                getContext().getPackageName(), PackageManager.GET_META_DATA);
            Bundle metadata = applicationInfo.metaData;
            Object projectNumberValue = metadata == null ? null : metadata.get(
                "id.edutest.student.PLAY_INTEGRITY_CLOUD_PROJECT_NUMBER");
            cloudProjectNumber = projectNumberValue instanceof Number
                ? ((Number) projectNumberValue).longValue()
                : projectNumberValue == null ? 0L : Long.parseLong(projectNumberValue.toString());
        } catch (PackageManager.NameNotFoundException | NumberFormatException error) {
            call.reject("Konfigurasi aplikasi Play Integrity tidak ditemukan.", error);
            return;
        }
        if (cloudProjectNumber <= 0L) {
            call.reject("Play Integrity belum dikonfigurasi untuk APK ini.");
            return;
        }

        StandardIntegrityManager manager = IntegrityManagerFactory.createStandard(getContext());
        StandardIntegrityTokenProvider provider = integrityTokenProvider;
        if (provider != null) {
            requestIntegrityToken(call, provider, requestHash);
            return;
        }

        manager.prepareIntegrityToken(
            PrepareIntegrityTokenRequest.builder()
                .setCloudProjectNumber(cloudProjectNumber)
                .build())
            .addOnSuccessListener(preparedProvider -> {
                integrityTokenProvider = preparedProvider;
                requestIntegrityToken(call, preparedProvider, requestHash);
            })
            .addOnFailureListener(error -> {
                Log.w(TAG, "Play Integrity provider could not be prepared.", error);
                call.reject("Verifikasi Play Integrity gagal disiapkan. Periksa Google Play Services dan koneksi internet.");
            });
    }

    private void requestIntegrityToken(
        PluginCall call,
        StandardIntegrityTokenProvider provider,
        String requestHash
    ) {
        provider.request(
            StandardIntegrityManager.StandardIntegrityTokenRequest.builder()
                .setRequestHash(requestHash)
                .build())
            .addOnSuccessListener(response -> {
                JSObject result = new JSObject();
                result.put("token", response.token());
                call.resolve(result);
            })
            .addOnFailureListener(error -> {
                Log.w(TAG, "Play Integrity token request failed.", error);
                integrityTokenProvider = null;
                call.reject("Perangkat tidak dapat menyelesaikan verifikasi Play Integrity.");
            });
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
