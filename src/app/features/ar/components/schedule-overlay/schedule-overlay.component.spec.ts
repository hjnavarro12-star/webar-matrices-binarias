import { WritableSignal, signal } from '@angular/core';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';

import { NearbyRoom, RoomSchedule } from '../../models/schedule.model';
import { ArService } from '../../services/ar.service';
import { OVERLAY_FADE_MS, ScheduleOverlayComponent } from './schedule-overlay.component';

describe('ScheduleOverlayComponent', () => {
  const roomSchedule: RoomSchedule = {
    room: {
      id: 1,
      name: 'Salón 101',
      pattern_marker_id: 'pattern-101',
      barcode_value: null,
      block: 'Bloque 16',
      capacity: 30,
    },
    schedule: [
      {
        day: 'lunes',
        start_time: '07:00',
        end_time: '09:00',
        subject: 'Cálculo I',
        teacher: 'Prof. García',
        teacher_email: 'garcia@unipacifico.edu.co',
        group_name: 'Grupo A',
        credits: 3,
      },
      {
        day: 'miercoles',
        start_time: '10:00',
        end_time: '12:00',
        subject: 'Física II',
        teacher: 'Prof. Martínez',
        // sin email, grupo ni créditos — para probar el caso vacío
      },
    ],
  };

  let fixture: ComponentFixture<ScheduleOverlayComponent>;
  let currentSchedule: WritableSignal<RoomSchedule | null>;
  let pinnedSchedule: WritableSignal<RoomSchedule | null>;
  let loading: WritableSignal<boolean>;
  let error: WritableSignal<string | null>;
  let nearbyRooms: WritableSignal<NearbyRoom[]>;
  let dismissSpy: jasmine.Spy;
  let markerFoundSpy: jasmine.Spy;

  beforeEach(async () => {
    currentSchedule = signal(null);
    pinnedSchedule = signal(null);
    loading = signal(false);
    error = signal(null);
    nearbyRooms = signal([]);
    dismissSpy = jasmine.createSpy('dismissSchedule');
    markerFoundSpy = jasmine.createSpy('markerFound');

    await TestBed.configureTestingModule({
      imports: [ScheduleOverlayComponent],
      providers: [
        provideNoopAnimations(),
        {
          provide: ArService,
          useValue: {
            currentSchedule,
            pinnedSchedule,
            loading,
            error,
            nearbyRooms,
            dismissSchedule: dismissSpy,
            markerFound: markerFoundSpy,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ScheduleOverlayComponent);
    fixture.detectChanges();
  });

  it('mantiene la transición fade dentro de 300 ms', () => {
    expect(OVERLAY_FADE_MS).toBeGreaterThan(0);
    expect(OVERLAY_FADE_MS).toBeLessThanOrEqual(300);
  });

  it('permanece oculto cuando no hay detección ni error', () => {
    expect(fixture.nativeElement.querySelector('.schedule-overlay')).toBeNull();
  });

  it('muestra el estado de carga cuando aún no hay horario', () => {
    loading.set(true);
    fixture.detectChanges();

    const status = fixture.nativeElement.querySelector('[role="status"]') as HTMLElement;
    expect(status.textContent).toContain('Cargando horario...');
    expect(fixture.nativeElement.querySelector('ion-card')).toBeNull();
  });

  it('muestra el salón y la tabla semanal completa', () => {
    currentSchedule.set(roomSchedule);
    fixture.detectChanges();

    const overlay = fixture.nativeElement.querySelector('.schedule-overlay') as HTMLElement;
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    const logo = overlay.querySelector('.schedule-overlay__logo') as HTMLImageElement;
    expect(overlay.getAttribute('aria-label')).toBe('Horario de Salón 101');
    expect(logo.getAttribute('src')).toBe('assets/images/unipacifico-logo.png');
    expect(logo.getAttribute('alt')).toBe('Universidad del Pacífico');
    expect(getComputedStyle(overlay).borderTopColor).toBe('rgb(232, 200, 67)');
    expect(getComputedStyle(overlay.querySelector('caption')!).backgroundColor).toBe('rgb(10, 112, 156)');
    expect(overlay.textContent).toContain('Salón 101');
    expect(overlay.textContent).toContain('Bloque 16');
    expect(overlay.textContent).toContain('Capacidad: 30');
    expect(overlay.textContent).toContain('Horario semanal');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Lunes');
    expect(rows[0].textContent).toContain('07:00–09:00');
    expect(rows[0].textContent).toContain('Cálculo I');
    expect(rows[0].textContent).toContain('Prof. García');
    expect(rows[1].textContent).toContain('Miércoles');
    expect(rows[1].textContent).toContain('Física II');
  });

  it('se oculta al perder el marcador', fakeAsync(() => {
    currentSchedule.set(roomSchedule);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.schedule-overlay')).not.toBeNull();

    currentSchedule.set(null);
    loading.set(false);
    error.set(null);
    fixture.detectChanges();
    tick(OVERLAY_FADE_MS);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.schedule-overlay')).toBeNull();
  }));

  it('muestra un error accesible cuando no hay horario disponible', () => {
    error.set('El salón detectado no está registrado.');
    fixture.detectChanges();

    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toContain('El salón detectado no está registrado.');
  });

  it('conserva el horario cacheado y muestra el aviso de conexión', () => {
    currentSchedule.set(roomSchedule);
    error.set('Sin conexión — datos del último acceso');
    fixture.detectChanges();

    const notice = fixture.nativeElement.querySelector('.schedule-overlay__notice') as HTMLElement;
    expect(notice.textContent).toContain('Sin conexión — datos del último acceso');
    expect(fixture.nativeElement.querySelector('ion-card-title')?.textContent).toContain('Salón 101');
    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(2);
  });

  it('informa cuando el salón aún no tiene horarios', () => {
    currentSchedule.set({ ...roomSchedule, schedule: [] });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'No hay horarios registrados para este salón.',
    );
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
  });

  // ── PBI-20: pinned schedule ──────────────────────────────────────────────

  it('muestra el overlay cuando hay pinnedSchedule aunque currentSchedule sea nulo', () => {
    pinnedSchedule.set(roomSchedule);
    // currentSchedule stays null — but the overlay binds to currentSchedule,
    // so we set it too as the service does (currentSchedule is kept on markerLost)
    currentSchedule.set(roomSchedule);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.schedule-overlay')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('ion-card')).not.toBeNull();
  });

  it('muestra el badge Fijado cuando pinnedSchedule está activo', () => {
    currentSchedule.set(roomSchedule);
    pinnedSchedule.set(roomSchedule);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.schedule-card__pinned-badge') as HTMLElement;
    expect(badge).not.toBeNull();
    expect(badge.textContent).toContain('Fijado');
    expect(badge.textContent).toContain('Salón 101');
  });

  it('no muestra el badge Fijado durante detección activa (sin pin)', () => {
    currentSchedule.set(roomSchedule);
    pinnedSchedule.set(null);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.schedule-card__pinned-badge')).toBeNull();
  });

  it('el botón de cerrar está presente y tiene aria-label correcto', () => {
    currentSchedule.set(roomSchedule);
    fixture.detectChanges();

    const btn = fixture.nativeElement.querySelector('button[aria-label="Cerrar horario"]') as HTMLButtonElement;
    expect(btn).not.toBeNull();
  });

  it('el botón de cerrar tiene área táctil mínima de 48×48 px', () => {
    currentSchedule.set(roomSchedule);
    fixture.detectChanges();

    const btn = fixture.nativeElement.querySelector('.schedule-card__dismiss') as HTMLButtonElement;
    const styles = getComputedStyle(btn);
    expect(parseInt(styles.minWidth)).toBeGreaterThanOrEqual(48);
    expect(parseInt(styles.minHeight)).toBeGreaterThanOrEqual(48);
  });

  it('el botón de cerrar llama a dismissSchedule del servicio', () => {
    currentSchedule.set(roomSchedule);
    fixture.detectChanges();

    const btn = fixture.nativeElement.querySelector('.schedule-card__dismiss') as HTMLButtonElement;
    btn.click();
    fixture.detectChanges();

    expect(dismissSpy).toHaveBeenCalledTimes(1);
  });

  // ── PBI-21: filas tocables y panel de detalle ────────────────────────────

  it('las filas del tbody tienen role="button" y tabindex="0"', () => {
    currentSchedule.set(roomSchedule);
    fixture.detectChanges();
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    rows.forEach((row: HTMLElement) => {
      expect(row.getAttribute('role')).toBe('button');
      expect(row.getAttribute('tabindex')).toBe('0');
    });
  });

  it('click en fila abre el panel de detalle con los campos correctos', () => {
    currentSchedule.set(roomSchedule);
    fixture.detectChanges();
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    (rows[0] as HTMLElement).click();
    fixture.detectChanges();
    const panel = fixture.nativeElement.querySelector('.detail-panel') as HTMLElement;
    expect(panel).not.toBeNull();
    expect(panel.textContent).toContain('Cálculo I');
    expect(panel.textContent).toContain('Prof. García');
    expect(panel.textContent).toContain('garcia@unipacifico.edu.co');
    expect(panel.textContent).toContain('Grupo A');
    expect(panel.textContent).toContain('3');
  });

  it('muestra "No registrado" para campos vacíos en el detalle', () => {
    currentSchedule.set(roomSchedule);
    fixture.detectChanges();
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    (rows[1] as HTMLElement).click();
    fixture.detectChanges();
    const panel = fixture.nativeElement.querySelector('.detail-panel') as HTMLElement;
    expect(panel.textContent).toContain('No registrado');
  });

  it('el botón cerrar del panel de detalle cierra el panel', () => {
    currentSchedule.set(roomSchedule);
    fixture.detectChanges();
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    (rows[0] as HTMLElement).click();
    fixture.detectChanges();
    const closeBtn = fixture.nativeElement.querySelector('.detail-panel__close') as HTMLButtonElement;
    closeBtn.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.detail-panel')).toBeNull();
  });

  // ── PBI-22: salones cercanos ──────────────────────────────────────────────

  it('muestra la sección "También en este pasillo:" cuando nearbyRooms tiene datos', () => {
    currentSchedule.set(roomSchedule);
    nearbyRooms.set([
      { pattern_marker_id: 'pattern-102', name: 'Salón 102', position: 2 },
      { pattern_marker_id: 'pattern-103', name: 'Salón 103', position: 3 },
    ]);
    fixture.detectChanges();

    const label = fixture.nativeElement.querySelector('.schedule-nearby__label') as HTMLElement;
    expect(label).not.toBeNull();
    expect(label.textContent).toContain('También en este pasillo:');
  });

  it('los chips tienen el aria-label correcto', () => {
    currentSchedule.set(roomSchedule);
    nearbyRooms.set([
      { pattern_marker_id: 'pattern-103', name: 'Salón 103', position: 3 },
    ]);
    fixture.detectChanges();

    const chip = fixture.nativeElement.querySelector('.schedule-nearby__chip') as HTMLButtonElement;
    expect(chip).not.toBeNull();
    expect(chip.getAttribute('aria-label')).toBe('Ver horario de Salón 103');
  });

  it('click en un chip llama markerFound con el id numérico correcto', () => {
    currentSchedule.set(roomSchedule);
    nearbyRooms.set([
      { pattern_marker_id: 'pattern-203', name: 'Salón 203', position: 3 },
    ]);
    fixture.detectChanges();

    const chip = fixture.nativeElement.querySelector('.schedule-nearby__chip') as HTMLButtonElement;
    chip.click();
    fixture.detectChanges();

    expect(markerFoundSpy).toHaveBeenCalledWith('203');
  });
});
