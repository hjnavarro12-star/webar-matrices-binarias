import { Capacitor, registerPlugin } from '@capacitor/core';
import { Injectable, OnDestroy, inject, signal } from '@angular/core';

interface NativeFlashlightPlugin {
  setEnabled(options: { enabled: boolean }): Promise<{ enabled: boolean }>;
}

type TorchConstraintSet = MediaTrackConstraintSet & { torch?: boolean };

const NativeFlashlight = registerPlugin<NativeFlashlightPlugin>('Flashlight');

@Injectable({ providedIn: 'root' })
export class FlashlightService implements OnDestroy {
  private readonly enabledState = signal(false);
  private readonly errorState = signal<string | null>(null);
  private errorTimer?: number;

  readonly enabled = this.enabledState.asReadonly();
  readonly error = this.errorState.asReadonly();

  async toggle(): Promise<void> {
    await this.setEnabled(!this.enabledState());
  }

  async disable(): Promise<void> {
    if (this.enabledState()) await this.setEnabled(false);
  }

  ngOnDestroy(): void {
    if (this.errorTimer !== undefined) {
      window.clearTimeout(this.errorTimer);
    }
    void this.disable();
  }

  private async setEnabled(enabled: boolean): Promise<void> {
    this.clearError();

    try {
      const track = this.currentVideoTrack();
      if (track) {
        try {
          await track.applyConstraints({
            advanced: [{ torch: enabled } as TorchConstraintSet],
          });
          this.enabledState.set(enabled);
          return;
        } catch {
          // Fall back to the native plugin when the WebView track cannot control torch.
        }
      }

      if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Flashlight')) {
        const result = await NativeFlashlight.setEnabled({ enabled });
        this.enabledState.set(result.enabled);
        return;
      }

      this.showError('El flash no está disponible en este navegador. Usa la APK en Android.');
    } catch {
      this.showError('No se pudo cambiar el flash.');
    }
  }

  private clearError(): void {
    if (this.errorTimer !== undefined) {
      window.clearTimeout(this.errorTimer);
      this.errorTimer = undefined;
    }
    this.errorState.set(null);
  }

  private showError(message: string): void {
    this.clearError();
    this.errorState.set(message);
    this.errorTimer = window.setTimeout(() => {
      this.errorState.set(null);
      this.errorTimer = undefined;
    }, 4000);
  }

  private currentVideoTrack(): MediaStreamTrack | null {
    const video = document.querySelector<HTMLVideoElement>('#arjs-video');
    const stream = video?.srcObject;
    return stream instanceof MediaStream ? stream.getVideoTracks()[0] ?? null : null;
  }
}
