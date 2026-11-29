package co.edu.unipacifico.webar;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(FlashlightPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
