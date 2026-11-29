import { Capacitor, registerPlugin } from '@capacitor/core';
import { Injectable, OnDestroy, inject, signal } from '@angular/core';

interface NativeFlashlightPlugin {
  setEnabled(options: { enabled: boolean }): Promise<{ enabled: boolean }>;
}

type TorchCapabilities = MediaTrackCapabilities & { torch?: boolean };
type TorchConstraintSet = MediaTrackConstraintSet & { torch?: boolean };

const NativeFlashlight = registerPlugin<NativeFlashlightPlugin>('Flashlight');

@Injectable({ providedIn: 'root' })
export class FlashlightService implements OnDestroy {
  private readonly enabledState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly enabled = this.enabledState.asReadonly();
  readonly error = this.errorState.asReadonly();

  async toggle(): Promise<void> {
    await this.setEnabled(!this.enabledState());
  }

  async disable(): Promise<void> {
    if (this.enabledState()) await this.setEnabled(false);
  }

  ngOnDestroy(): void {
    void this.disable();
  }

  private async setEnabled(enabled: boolean): Promise<void> {
    this.errorState.set(null);

    try {
      if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Flashlight')) {
        const result = await NativeFlashlight.setEnabled({ enabled });
        this.enabledState.set(result.enabled);
        return;
      }

      const track = this.currentVideoTrack();
      if (!track || !this.supportsTorch(track)) {
        this.errorState.set('El flash no está disponible en este navegador. Usa la APK en Android.');
        return;
      }

      await track.applyConstraints({
        advanced: [{ torch: enabled } as TorchConstraintSet],
      });
      this.enabledState.set(enabled);
    } catch {
      this.errorState.set('No se pudo cambiar el flash.');
    }
  }

  private currentVideoTrack(): MediaStreamTrack | null {
    const video = document.querySelector<HTMLVideoElement>('#arjs-video');
    const stream = video?.srcObject;
    return stream instanceof MediaStream ? stream.getVideoTracks()[0] ?? null : null;
  }

  private supportsTorch(track: MediaStreamTrack): boolean {
    return (track.getCapabilities() as TorchCapabilities).torch === true;
  }
}
