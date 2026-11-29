package co.edu.unipacifico.webar;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "Flashlight")
public class FlashlightPlugin extends Plugin {
    private CameraManager cameraManager;
    private String cameraId;
    private boolean torchOn;

    @PluginMethod
    public void setEnabled(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled");
        if (enabled == null) {
            call.reject("El parámetro enabled es obligatorio.");
            return;
        }

        try {
            if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.CAMERA)
                != PackageManager.PERMISSION_GRANTED) {
                call.reject("Se requiere permiso de cámara para usar el flash.");
                return;
            }

            if (cameraManager == null) {
                cameraManager = (CameraManager) getContext().getSystemService(Context.CAMERA_SERVICE);
            }
            if (cameraId == null) {
                cameraId = findFlashCamera();
            }
            if (cameraManager == null || cameraId == null) {
                call.reject("Este dispositivo no tiene flash disponible.");
                return;
            }

            cameraManager.setTorchMode(cameraId, enabled);
            torchOn = enabled;

            JSObject result = new JSObject();
            result.put("enabled", torchOn);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("No se pudo cambiar el flash.", error);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (torchOn && cameraManager != null && cameraId != null) {
            try {
                cameraManager.setTorchMode(cameraId, false);
            } catch (Exception ignored) {
                // The camera service may already be unavailable during teardown.
            }
        }
        super.handleOnDestroy();
    }

    private String findFlashCamera() {
        if (cameraManager == null) return null;
        try {
            for (String id : cameraManager.getCameraIdList()) {
                CameraCharacteristics characteristics = cameraManager.getCameraCharacteristics(id);
                Boolean flashAvailable = characteristics.get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                if (Boolean.TRUE.equals(flashAvailable)) return id;
            }
        } catch (Exception ignored) {
            return null;
        }
        return null;
    }
}
