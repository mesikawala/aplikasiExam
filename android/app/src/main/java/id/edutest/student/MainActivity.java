package id.edutest.student;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.PluginHandle;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ExamSecurityPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    @Override
    public void onMultiWindowModeChanged(boolean isInMultiWindowMode) {
        super.onMultiWindowModeChanged(isInMultiWindowMode);
        if (getBridge() == null) return;
        PluginHandle handle = getBridge().getPlugin("ExamSecurity");
        if (handle != null && handle.getInstance() instanceof ExamSecurityPlugin) {
            ((ExamSecurityPlugin) handle.getInstance()).publishMultiWindowChanged(isInMultiWindowMode);
        }
    }
}
