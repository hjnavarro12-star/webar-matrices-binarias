import { animate, style, transition, trigger } from '@angular/animations';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { IonicModule } from '@ionic/angular';

import { ScheduleEntry } from '../../models/schedule.model';
import { ArService } from '../../services/ar.service';

export const OVERLAY_FADE_MS = 180;

@Component({
  selector: 'app-schedule-overlay',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonicModule],
  animations: [
    trigger('overlayFade', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(8px)' }),
        animate(`${OVERLAY_FADE_MS}ms ease-out`, style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
      transition(':leave', [
        style({ opacity: 1, transform: 'translateY(0)' }),
        animate(`${OVERLAY_FADE_MS}ms ease-in`, style({ opacity: 0, transform: 'translateY(8px)' })),
      ]),
    ]),
  ],
  template: `
    @if (loading() && !schedule()) {
      <section @overlayFade class="schedule-overlay schedule-overlay--status" role="status" aria-live="polite">
        <ion-spinner name="crescent" aria-hidden="true"></ion-spinner>
        <p>Cargando horario...</p>
      </section>
    } @else if (schedule(); as roomSchedule) {
      <section
        @overlayFade
        class="schedule-overlay"
        role="region"
        [attr.aria-label]="'Horario de ' + roomSchedule.room.name"
      >
        <div class="schedule-overlay__brand">
          <img
            class="schedule-overlay__logo"
            src="assets/images/unipacifico-logo.png"
            alt="Universidad del Pacífico"
          />
          <span>Horarios por salón</span>
        </div>

        @if (error()) {
          <p class="schedule-overlay__notice" role="status">{{ error() }}</p>
        }

        <ion-card class="schedule-card">
          <ion-card-header>
            <div class="schedule-card__header-row">
              <div class="schedule-card__header-text">
                <ion-card-title>{{ roomSchedule.room.name }}</ion-card-title>
                <p class="schedule-card__meta">
                  {{ roomSchedule.room.block }}
                  @if (roomSchedule.room.capacity) {
                    · Capacidad: {{ roomSchedule.room.capacity }}
                  }
                </p>
                @if (pinned()) {
                  <span class="schedule-card__pinned-badge" role="status" aria-live="polite">
                    📌 Fijado — {{ roomSchedule.room.name }}
                  </span>
                }
              </div>
              <button
                class="schedule-card__dismiss"
                type="button"
                aria-label="Cerrar horario"
                (click)="dismiss()"
              >✕</button>
            </div>
          </ion-card-header>

          <ion-card-content>
            @if (roomSchedule.schedule.length) {
              <div
                class="schedule-overlay__table"
                tabindex="0"
                role="region"
                aria-label="Tabla de horario semanal"
              >
                <table>
                  <caption>Horario semanal</caption>
                  <colgroup>
                    <col class="col-day" />
                    <col class="col-time" />
                    <col class="col-subject" />
                    <col class="col-teacher" />
                  </colgroup>
                  <thead>
                    <tr>
                      <th scope="col">Día</th>
                      <th scope="col">Hora</th>
                      <th scope="col">Materia</th>
                      <th scope="col">Docente</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (entry of roomSchedule.schedule; track $index) {
                      <tr
                        role="button"
                        tabindex="0"
                        [attr.aria-label]="'Ver detalle de ' + entry.subject"
                        (click)="showDetail(entry)"
                        (keydown.enter)="showDetail(entry)"
                        (keydown.space)="showDetail(entry)"
                      >
                        <td>{{ dayLabels[entry.day] }}</td>
                        <td>{{ entry.start_time }}–{{ entry.end_time }}</td>
                        <td>{{ entry.subject }}</td>
                        <td>{{ entry.teacher }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <p class="schedule-overlay__empty">No hay horarios registrados para este salón.</p>
            }

            @if (nearby().length) {
              <div class="schedule-nearby">
                <p class="schedule-nearby__label">También en este pasillo:</p>
                <div class="schedule-nearby__chips" role="list">
                  @for (room of nearby(); track room.pattern_marker_id) {
                    <button
                      class="schedule-nearby__chip"
                      type="button"
                      role="listitem"
                      [attr.aria-label]="'Ver horario de ' + room.name"
                      (click)="loadNearby(room.pattern_marker_id)"
                    >{{room.name}}</button>
                  }
                </div>
              </div>
            }
          </ion-card-content>
        </ion-card>

        @if (selectedEntry(); as detail) {
          <div
            class="detail-panel"
            role="dialog"
            aria-modal="true"
            [attr.aria-label]="'Detalle de ' + detail.subject"
          >
            <div class="detail-panel__header">
              <h3 class="detail-panel__title">{{detail.subject}}</h3>
              <button
                class="detail-panel__close"
                type="button"
                aria-label="Cerrar detalle"
                (click)="closeDetail()"
              >✕</button>
            </div>
            <dl class="detail-panel__list">
              <dt>Docente</dt>
              <dd>{{detail.teacher}}</dd>
              <dt>Email</dt>
              <dd>{{detail.teacher_email || 'No registrado'}}</dd>
              <dt>Grupo</dt>
              <dd>{{detail.group_name || 'No registrado'}}</dd>
              <dt>Créditos</dt>
              <dd>{{detail.credits != null ? detail.credits : 'No registrado'}}</dd>
              <dt>Horario</dt>
              <dd>{{dayLabels[detail.day]}} {{detail.start_time}}–{{detail.end_time}}</dd>
            </dl>
          </div>
        }
      </section>
    } @else if (error()) {
      <section @overlayFade class="schedule-overlay schedule-overlay--error" role="alert">
        <p>{{ error() }}</p>
      </section>
    }
  `,
  styles: [`
    :host {
      position: fixed;
      right: 12px;
      bottom: max(12px, env(safe-area-inset-bottom));
      left: 12px;
      z-index: 10000;
      display: block;
      pointer-events: none;
    }

    .schedule-overlay {
      width: min(100%, 560px);
      max-height: 52vh;
      max-height: 52dvh;
      margin: 0 auto;
      padding: 12px;
      overflow: auto;
      color: #fff;
      background: rgba(5, 22, 31, 0.88);
      border: 1px solid var(--color-accent);
      border-radius: 18px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.38);
      font-family: Roboto, sans-serif;
      pointer-events: auto;
      position: relative;
    }

    .schedule-overlay__brand {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin: 0 2px 10px;
    }

    .schedule-overlay__logo {
      flex: 0 0 auto;
      width: 140px;
      height: 38px;
      object-fit: contain;
      padding: 4px 8px;
      background: #fff;
      border-radius: 8px;
    }

    .schedule-overlay__brand span {
      color: #d7e5ec;
      font-size: 13px;
      font-weight: 600;
      line-height: 1.3;
      text-align: right;
    }

    .schedule-overlay--status,
    .schedule-overlay--error {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      min-height: 64px;
      padding: 16px;
      font-size: 16px;
      line-height: 1.4;
      text-align: center;
    }

    .schedule-overlay--error {
      background: rgba(110, 24, 24, 0.94);
      border-color: rgba(255, 255, 255, 0.45);
    }

    .schedule-overlay--status ion-spinner {
      flex: 0 0 auto;
      width: 26px;
      height: 26px;
      color: var(--color-accent);
    }

    .schedule-overlay__notice {
      margin: 0 2px 10px;
      padding: 9px 10px;
      color: #fff4bd;
      background: rgba(232, 200, 67, 0.14);
      border-left: 3px solid var(--color-accent);
      border-radius: 6px;
      font-size: 15px;
      line-height: 1.35;
    }

    .schedule-card {
      --background: transparent;
      --color: #fff;
      margin: 0;
      border-radius: 12px;
      box-shadow: none;
    }

    .schedule-card ion-card-header {
      padding: 2px 4px 10px;
    }

    .schedule-card__header-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
      /* 76px reserved on the right for flash button, 48px for dismiss button */
      padding-right: 0;
    }

    .schedule-card__header-text {
      flex: 1 1 auto;
      min-width: 0;
    }

    .schedule-card__dismiss {
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      /* Minimum 48×48 touch target */
      min-width: 48px;
      min-height: 48px;
      padding: 0;
      color: #d7e5ec;
      background: transparent;
      border: none;
      border-radius: 50%;
      font-size: 18px;
      line-height: 1;
      cursor: pointer;
      touch-action: manipulation;
      /* Keep clear of flash button (76px from right edge of overlay) */
      margin-right: calc(76px - 48px);
    }

    .schedule-card__dismiss:hover,
    .schedule-card__dismiss:focus-visible {
      color: #fff;
      background: rgba(255, 255, 255, 0.12);
      outline: none;
    }

    .schedule-card__dismiss:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: 2px;
    }

    .schedule-card ion-card-title {
      color: #fff;
      font-size: clamp(22px, 6vw, 28px);
      font-weight: 700;
      line-height: 1.15;
    }

    .schedule-card__meta {
      margin-top: 5px;
      color: #d7e5ec;
      font-size: 14px;
      line-height: 1.35;
    }

    .schedule-card__pinned-badge {
      display: inline-block;
      margin-top: 6px;
      padding: 3px 10px;
      color: #fff4bd;
      background: rgba(232, 200, 67, 0.18);
      border: 1px solid rgba(232, 200, 67, 0.45);
      border-radius: 20px;
      font-size: 13px;
      font-weight: 600;
      line-height: 1.3;
    }

    .schedule-card ion-card-content {
      padding: 0;
      color: #fff;
      font-size: 15px;
    }

    .schedule-overlay__table {
      max-height: 32vh;
      max-height: 32dvh;
      overflow: auto;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 10px;
      -webkit-overflow-scrolling: touch;
    }

    .schedule-overlay__table:focus-visible {
      outline: 3px solid var(--color-accent);
      outline-offset: 2px;
    }

    table {
      width: 100%;
      min-width: 300px;
      border-collapse: collapse;
      table-layout: fixed;
      font-size: 15px;
      line-height: 1.35;
    }

    caption {
      padding: 9px 10px;
      color: #fff;
      background: var(--color-primary);
      font-size: 14px;
      font-weight: 700;
      text-align: left;
    }

    .col-day { width: 17%; }
    .col-time { width: 23%; }
    .col-subject { width: 34%; }
    .col-teacher { width: 26%; }

    th,
    td {
      padding: 9px 7px;
      overflow-wrap: anywhere;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
      text-align: left;
      vertical-align: top;
    }

    th {
      position: sticky;
      top: 0;
      z-index: 1;
      color: #fff;
      background: var(--color-primary);
      font-size: 13px;
    }

    tbody tr:last-child td {
      border-bottom: 0;
    }

    tbody tr {
      cursor: pointer;
    }

    tbody tr:hover {
      background: rgba(255, 255, 255, 0.08);
    }

    .detail-panel {
      position: absolute;
      inset: 0;
      z-index: 10;
      display: flex;
      flex-direction: column;
      padding: 16px;
      background: rgba(5, 22, 31, 0.97);
      border: 1px solid var(--color-accent);
      border-radius: 18px;
      overflow: auto;
    }

    .detail-panel__header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 12px;
    }

    .detail-panel__title {
      margin: 0;
      color: #fff;
      font-size: clamp(18px, 5vw, 22px);
      font-weight: 700;
      line-height: 1.2;
    }

    .detail-panel__close {
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      min-width: 44px;
      min-height: 44px;
      padding: 0;
      color: #d7e5ec;
      background: transparent;
      border: none;
      border-radius: 50%;
      font-size: 18px;
      cursor: pointer;
      touch-action: manipulation;
    }

    .detail-panel__close:hover,
    .detail-panel__close:focus-visible {
      color: #fff;
      background: rgba(255, 255, 255, 0.12);
      outline: none;
    }

    .detail-panel__close:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: 2px;
    }

    .detail-panel__list {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 6px 12px;
      margin: 0;
      color: #d7e5ec;
      font-size: 15px;
      line-height: 1.4;
    }

    .detail-panel__list dt {
      color: #9fb8c4;
      font-size: 13px;
      font-weight: 600;
      align-self: start;
      padding-top: 1px;
    }

    .detail-panel__list dd {
      margin: 0;
      color: #fff;
      overflow-wrap: anywhere;
    }

    .schedule-overlay__empty {
      padding: 8px 4px 4px;
      color: #e2edf2;
      font-size: 16px;
      line-height: 1.4;
    }

    @media (max-width: 360px) {
      :host {
        right: 8px;
        left: 8px;
      }

      .schedule-overlay {
        padding: 10px;
      }

      .schedule-overlay__brand span {
        display: none;
      }

      th,
      td {
        padding: 8px 5px;
      }

      .schedule-card__dismiss {
        margin-right: 0;
      }
    }

    @media (max-height: 560px) {
      .schedule-overlay {
        max-height: 46vh;
        max-height: 46dvh;
      }

      .schedule-overlay__table {
        max-height: 27vh;
        max-height: 27dvh;
      }
    }

    .schedule-nearby {
      padding-top: 12px;
    }

    .schedule-nearby__label {
      color: var(--ion-color-primary, #3880ff);
      font-size: 13px;
      margin-bottom: 8px;
      font-weight: 600;
    }

    .schedule-nearby__chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .schedule-nearby__chip {
      background: rgba(255, 255, 255, 0.15);
      color: white;
      border: none;
      border-radius: 16px;
      padding: 6px 14px;
      font-size: 14px;
      cursor: pointer;
      pointer-events: auto;
    }

    .schedule-nearby__chip:hover {
      background: rgba(255, 255, 255, 0.25);
    }
  `],
})
export class ScheduleOverlayComponent {
  protected readonly arService = inject(ArService);

  protected readonly dayLabels: Record<ScheduleEntry['day'], string> = {
    lunes: 'Lunes',
    martes: 'Martes',
    miercoles: 'Miércoles',
    jueves: 'Jueves',
    viernes: 'Viernes',
    sabado: 'Sábado',
  };

  protected readonly schedule = this.arService.currentSchedule;
  protected readonly loading = this.arService.loading;
  protected readonly error = this.arService.error;
  protected readonly pinned = this.arService.pinnedSchedule;
  protected readonly nearby = this.arService.nearbyRooms;

  protected readonly selectedEntry = signal<ScheduleEntry | null>(null);

  protected showDetail(entry: ScheduleEntry): void {
    this.selectedEntry.set(entry);
  }

  protected closeDetail(): void {
    this.selectedEntry.set(null);
  }

  protected dismiss(): void {
    this.arService.dismissSchedule();
  }

  protected loadNearby(patternMarkerId: string): void {
    const salonId = patternMarkerId.replace('pattern-', '');
    this.arService.markerFound(salonId);
  }
}
