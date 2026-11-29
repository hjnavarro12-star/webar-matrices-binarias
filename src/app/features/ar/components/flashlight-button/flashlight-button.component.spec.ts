import { WritableSignal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FlashlightService } from '../../services/flashlight.service';
import { FlashlightButtonComponent } from './flashlight-button.component';

describe('FlashlightButtonComponent', () => {
  let fixture: ComponentFixture<FlashlightButtonComponent>;
  let enabled: WritableSignal<boolean>;
  let toggle: jasmine.Spy;

  beforeEach(async () => {
    enabled = signal(false);
    toggle = jasmine.createSpy('toggle').and.returnValue(Promise.resolve());

    await TestBed.configureTestingModule({
      imports: [FlashlightButtonComponent],
      providers: [{ provide: FlashlightService, useValue: { enabled, toggle } }],
    }).compileComponents();

    fixture = TestBed.createComponent(FlashlightButtonComponent);
    fixture.detectChanges();
  });

  it('muestra el estado apagado y activa el servicio al pulsar', () => {
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.textContent?.trim()).toBe('');
    expect(button.querySelector('svg')).not.toBeNull();
    expect(button.getAttribute('aria-label')).toBe('Activar flash');
    expect(button.getAttribute('aria-pressed')).toBe('false');

    button.click();

    expect(toggle).toHaveBeenCalledTimes(1);
  });

  it('refleja el estado activo y cambia la etiqueta accesible', () => {
    enabled.set(true);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.textContent?.trim()).toBe('');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.getAttribute('aria-label')).toBe('Desactivar flash');
    expect(button.classList.contains('is-active')).toBeTrue();
  });
});
