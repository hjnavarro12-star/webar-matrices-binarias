import { fakeAsync, TestBed, tick } from '@angular/core/testing';

import { FlashlightService } from './flashlight.service';

describe('FlashlightService', () => {
  let service: FlashlightService;

  beforeEach(() => {
    service = TestBed.inject(FlashlightService);
  });

  afterEach(() => {
    document.querySelectorAll<HTMLVideoElement>('#arjs-video').forEach(video => {
      if (video.srcObject instanceof MediaStream) {
        video.srcObject.getTracks().forEach(track => track.stop());
      }
      video.remove();
    });
  });

  it('inicia apagado y sin error', () => {
    expect(service.enabled()).toBeFalse();
    expect(service.error()).toBeNull();
  });

  it('informa cuando el navegador no ofrece torch', async () => {
    await service.toggle();

    expect(service.enabled()).toBeFalse();
    expect(service.error()).toContain('Usa la APK en Android');
  });

  it('oculta el error automáticamente después de cuatro segundos', fakeAsync(() => {
    service.toggle();
    tick(4000);

    expect(service.error()).toBeNull();
  }));

  it('alterna torch mediante applyConstraints cuando la pista lo admite', async () => {
    const canvas = document.createElement('canvas');
    const stream = canvas.captureStream(1);
    const track = stream.getVideoTracks()[0];
    const video = document.createElement('video');
    video.id = 'arjs-video';
    video.srcObject = stream;
    document.body.appendChild(video);

    const applyConstraints = spyOn(track, 'applyConstraints').and.returnValue(Promise.resolve());

    await service.toggle();
    expect(service.enabled()).toBeTrue();
    expect(applyConstraints).toHaveBeenCalledWith({
      advanced: [{ torch: true } as unknown as MediaTrackConstraintSet],
    });

    await service.toggle();
    expect(service.enabled()).toBeFalse();
    expect(applyConstraints).toHaveBeenCalledWith({
      advanced: [{ torch: false } as unknown as MediaTrackConstraintSet],
    });
  });
});
