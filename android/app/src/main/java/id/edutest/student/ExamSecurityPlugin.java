package id.edutest.student;

import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "ExamSecurity")
public class ExamSecurityPlugin extends Plugin {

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
        publishMultiWindowChanged(isInMultiWindowMode());
        JSObject data = new JSObject();
        data.put("at", System.currentTimeMillis());
        notifyListeners("appResumed", data);
    }

    @Override
    protected void handleOnPause() {
        JSObject data = new JSObject();
        data.put("at", System.currentTimeMillis());
        notifyListeners("appPaused", data);
    }
}
