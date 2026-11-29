import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  ViewEncapsulation,
  inject,
} from '@angular/core';

import { FlashlightButtonComponent } from '../flashlight-button/flashlight-button.component';
import { ScheduleOverlayComponent } from '../schedule-overlay/schedule-overlay.component';
import { ArService } from '../../services/ar.service';
import { CameraPermissionService } from '../../services/camera-permission.service';
import { FlashlightService } from '../../services/flashlight.service';

type ArWindow = Window & {
  AFRAME?: unknown;
  ARjs?: unknown;
};

type ArQuaternion = {
  x: number;
  y: number;
  z: number;
  w: number;
  clone(): ArQuaternion;
  copy(value: ArQuaternion): ArQuaternion;
  invert(): ArQuaternion;
  multiply(value: ArQuaternion): ArQuaternion;
  setFromAxisAngle(axis: { x: number; y: number; z: number }, angle: number): ArQuaternion;
};

type ArObject3D = {
  visible?: boolean;
  quaternion: ArQuaternion;
  onBeforeRender?: () => void;
  updateMatrixWorld?: (force?: boolean) => void;
  getWorldQuaternion(target: ArQuaternion): ArQuaternion;
};

type ArEntity = HTMLElement & {
  object3D?: ArObject3D;
};

type ArLabelPair = {
  marker: ArEntity;
  label: ArEntity;
  localQuaternion?: ArQuaternion;
};

type ArScene = HTMLElement & {
  pause?: () => void;
  renderer?: {
    setAnimationLoop: (callback: (() => void) | null) => void;
    dispose: () => void;
  };
  systems?: {
    arjs?: {
      _arSession?: {
        arSource?: {
          dispose: () => void;
          onResize: () => void;
          copyElementSizeTo: (element: HTMLElement) => void;
        };
      };
    };
  };
};

@Component({
  selector: 'app-ar-view',
  standalone: true,
  imports: [FlashlightButtonComponent, ScheduleOverlayComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <div #mount id="ar-mount" aria-hidden="true"></div>
    <div class="ar-status-stack">
      <div
        id="ar-status"
        [attr.data-state]="statusState"
        [attr.data-salon]="currentSalon"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >{{ statusMsg }}</div>
      @if (flashlight.error()) {
        <p id="flashlight-error" role="alert">{{ flashlight.error() }}</p>
      }
    </div>
    <app-flashlight-button />
    <app-schedule-overlay />
  `,
  styles: [`
    app-ar-view {
      position: fixed;
      inset: 0;
      z-index: 1;
      display: block;
      width: 100%;
      height: 100%;
      height: 100dvh;
      overflow: hidden;
      background: transparent;
    }

    #ar-mount,
    #ar-mount a-scene {
      display: block;
      width: 100%;
      height: 100%;
    }

    #ar-mount .a-canvas {
      width: 100% !important;
      height: 100% !important;
    }

    body {
      width: 100% !important;
      height: 100% !important;
      margin: 0 !important;
    }

    #arjs-video {
      position: fixed !important;
      inset: 0;
      z-index: 0 !important;
      width: 100% !important;
      height: 100% !important;
      margin: 0 !important;
      object-fit: cover;
    }

    .ar-status-stack {
      position: fixed;
      top: max(10px, env(safe-area-inset-top));
      left: 50%;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      width: max-content;
      max-width: 90vw;
      transform: translateX(-50%);
      pointer-events: none;
    }

    #ar-status {
      max-width: 90vw;
      padding: 10px 20px;
      border-radius: 8px;
      background: rgba(0, 0, 0, 0.8);
      color: #fff;
      font-family: sans-serif;
      font-size: 20px;
      text-align: center;
    }

    #flashlight-error {
      width: min(320px, calc(100vw - 24px));
      margin: 0;
      padding: 10px 12px;
      border-radius: 8px;
      background: rgba(110, 24, 24, 0.95);
      color: #fff;
      font-family: sans-serif;
      font-size: 14px;
      line-height: 1.35;
      text-align: center;
      pointer-events: auto;
    }

    #ar-status[data-state='error'] {
      background: rgba(153, 27, 27, 0.95);
    }

    #error-popup {
      display: none !important;
    }
  `],
})
export class ArViewComponent implements AfterViewInit, OnDestroy {
  protected readonly arAvailable = Boolean(
    (window as ArWindow).AFRAME && (window as ArWindow).ARjs,
  );

  protected readonly salones = [
    '101', '102', '103', '104', '105',
    '201', '202', '203', '204', '205',
    '301', '302', '303', '304', '305',
  ];

  protected statusMsg = this.arAvailable
    ? 'Iniciando cámara...'
    : 'No se pudieron cargar A-Frame o AR.js.';
  protected statusState: 'loading' | 'ready' | 'error' = this.arAvailable
    ? 'loading'
    : 'error';

  @ViewChild('mount', { static: true })
  private mountRef?: ElementRef<HTMLDivElement>;

  private readonly ngZone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly cameraPermission = inject(CameraPermissionService);
  private readonly arService = inject(ArService);
  protected readonly flashlight = inject(FlashlightService);
  private readonly listeners = new AbortController();
  private readonly markerTimers = new Map<string, number>();
  private readonly detectedSalons = new Set<string>();
  private readonly arLabels: ArLabelPair[] = [];
  private readonly orientedLabelObjects = new WeakSet<ArObject3D>();
  protected currentSalon?: string;
  private scene?: ArScene;
  private labelOrientationTimer?: number;

  async ngAfterViewInit(): Promise<void> {
    const mount = this.mountRef?.nativeElement;
    if (!this.arAvailable || !mount) {
      return;
    }

    const permission = await this.cameraPermission.request();
    if (permission === 'denied') {
      this.setStatus(
        'Permiso de cámara denegado. Habilítalo en Configuración y vuelve a intentarlo.',
        'error',
      );
      return;
    }
    if (permission === 'error') {
      this.setStatus(
        'No se pudo solicitar el permiso de cámara. Revisa la configuración de Android.',
        'error',
      );
      return;
    }

    if (this.listeners.signal.aborted) return;

    this.arService.warmup();
    this.ngZone.runOutsideAngular(() => {
      const signal = this.listeners.signal;
      window.addEventListener('camera-init', this.onCameraInit, { signal });
      window.addEventListener('camera-error', this.onCameraError, { signal });

      const scene = document.createElement('a-scene');
      scene.setAttribute('embedded', '');
      scene.setAttribute(
        'arjs',
        'sourceType: webcam; sourceWidth: 1280; sourceHeight: 960; ' +
        'canvasWidth: 640; canvasHeight: 480; maxDetectionRate: 20; ' +
        'patternRatio: 0.5; detectionMode: mono; labelingMode: black_region; ' +
        'cameraParametersUrl: /assets/vendor/camera_para.dat',
      );
      scene.setAttribute(
        'renderer',
        'alpha: true; maxCanvasWidth: 720; maxCanvasHeight: 1280',
      );
      scene.setAttribute('vr-mode-ui', 'enabled: false');

      for (const salon of this.salones) {
        const marker = document.createElement('a-marker');
        marker.setAttribute('type', 'pattern');
        marker.setAttribute('data-salon', salon);
        marker.setAttribute('url', `assets/markers/pattern-${salon}.patt`);
        marker.setAttribute('minConfidence', '0.75');
        marker.setAttribute('smooth', 'true');
        marker.setAttribute('smoothCount', '5');
        marker.setAttribute('smoothTolerance', '0.01');
        marker.setAttribute('smoothThreshold', '2');
        marker.addEventListener('markerFound', () => {
          this.onMarkerFound(salon);
        }, { signal });
        marker.addEventListener('markerLost', () => {
          this.onMarkerLost(salon);
        }, { signal });

        const label = document.createElement('a-text');
        label.setAttribute('data-ar-label', '');
        label.setAttribute('value', `Salon ${salon}`);
        label.setAttribute('font', 'assets/vendor/Exo2Bold.fnt');
        label.setAttribute('fontImage', 'assets/vendor/Exo2Bold.png');
        label.setAttribute('position', '0 0 0.05');
        label.setAttribute('align', 'center');
        label.setAttribute('color', this.colorFor(salon));
        label.setAttribute('scale', '1.8 1.8 1.8');
        label.setAttribute('side', 'double');

        this.arLabels.push({
          marker: marker as ArEntity,
          label: label as ArEntity,
        });
        marker.appendChild(label);
        scene.appendChild(marker);
      }

      const camera = document.createElement('a-entity');
      camera.setAttribute('camera', '');
      scene.appendChild(camera);

      this.scene = scene as ArScene;
      mount.replaceChildren(scene);
      this.startLabelOrientationLoop(camera as ArEntity);
    });
  }

  private startLabelOrientationLoop(camera: ArEntity): void {
    const start = (): void => {
      const cameraObject = camera.object3D;
      if (!cameraObject) {
        this.labelOrientationTimer = window.setTimeout(start, 50);
        return;
      }

      const cameraQuaternion = cameraObject.quaternion.clone();
      const parentQuaternion = cameraObject.quaternion.clone();
      const pitchQuaternion = cameraObject.quaternion.clone().setFromAxisAngle(
        { x: 1, y: 0, z: 0 },
        -Math.PI / 6,
      );

      const updateLabels = (): void => {
        if (this.listeners.signal.aborted) return;

        const desiredWorldQuaternion = cameraQuaternion
          .copy(cameraObject.quaternion)
          .multiply(pitchQuaternion);

        for (const pair of this.arLabels) {
          const { marker, label } = pair;
          const markerObject = marker.object3D;
          const labelObject = label.object3D;
          if (!markerObject || !labelObject) {
            continue;
          }

          const pairQuaternion = pair.localQuaternion ??= cameraObject.quaternion.clone();
          markerObject.getWorldQuaternion(parentQuaternion);
          pairQuaternion.copy(parentQuaternion).invert().multiply(desiredWorldQuaternion);
          labelObject.quaternion.copy(pairQuaternion);

          if (!this.orientedLabelObjects.has(labelObject)) {
            labelObject.onBeforeRender = () => {
              labelObject.quaternion.copy(pairQuaternion);
              labelObject.updateMatrixWorld?.(true);
            };
            this.orientedLabelObjects.add(labelObject);
          }
        }
      };

      this.labelOrientationTimer = window.setInterval(updateLabels, 1000 / 30);
      updateLabels();
    };

    start();
  }

  ngOnDestroy(): void {
    this.listeners.abort();
    if (this.labelOrientationTimer !== undefined) {
      window.clearTimeout(this.labelOrientationTimer);
      window.clearInterval(this.labelOrientationTimer);
    }
    this.clearDetection();

    const scene = this.scene;
    if (scene) {
      scene.pause?.();
      scene.renderer?.setAnimationLoop(null);

      const arSource = scene.systems?.arjs?._arSession?.arSource;
      if (arSource) {
        // AR.js keeps resize callbacks that would access the disposed source.
        arSource.onResize = () => {};
        arSource.copyElementSizeTo = () => {};
        arSource.dispose?.();
      }

      scene.renderer?.dispose?.();
      document.body.style.removeProperty('width');
      document.body.style.removeProperty('height');
      document.body.style.removeProperty('margin-left');
      document.body.style.removeProperty('margin-top');
    }

    document.getElementById('error-popup')?.remove();
  }

  private readonly onMarkerFound = (salon: string): void => {
    const previousTimer = this.markerTimers.get(salon);
    if (previousTimer) window.clearTimeout(previousTimer);

    // Descarta detecciones transitorias antes de actualizar el banner.
    const timer = window.setTimeout(() => {
      this.markerTimers.delete(salon);
      this.detectedSalons.add(salon);
      this.currentSalon = salon;
      this.arService.markerFound(salon);
      this.setStatus(`Salón ${salon} detectado`, 'ready');
    }, 120);
    this.markerTimers.set(salon, timer);
  };

  private readonly onMarkerLost = (salon: string): void => {
    const timer = this.markerTimers.get(salon);
    if (timer) window.clearTimeout(timer);
    this.markerTimers.delete(salon);
    this.detectedSalons.delete(salon);

    if (this.currentSalon !== salon) return;

    const nextSalon = Array.from(this.detectedSalons).at(-1);
    if (nextSalon) {
      this.currentSalon = nextSalon;
      this.arService.markerFound(nextSalon);
      this.setStatus(`Salón ${nextSalon} detectado`, 'ready');
      return;
    }

    this.currentSalon = undefined;
    this.arService.markerLost();
    this.setStatus('Apunta al marcador del salón', 'ready');
  };

  private readonly onCameraInit = (): void => {
    this.clearDetection();
    this.setStatus('Apunta al marcador del salón', 'ready');
  };

  private readonly onCameraError = (): void => {
    this.clearDetection();
    this.setStatus(
      'No se pudo acceder a la cámara. Verifica el permiso y vuelve a intentarlo.',
      'error',
    );
  };

  private clearDetection(): void {
    for (const timer of this.markerTimers.values()) {
      window.clearTimeout(timer);
    }
    this.markerTimers.clear();
    this.detectedSalons.clear();
    this.currentSalon = undefined;
    this.arService.markerLost();
  }

  private setStatus(
    message: string,
    state: 'loading' | 'ready' | 'error',
  ): void {
    this.ngZone.run(() => {
      this.statusMsg = message;
      this.statusState = state;
      this.cdr.markForCheck();
    });
  }

  private colorFor(salon: string): string {
    if (salon.startsWith('1')) return '#0a709c';
    if (salon.startsWith('2')) return '#e8c843';
    return '#ffffff';
  }
}
