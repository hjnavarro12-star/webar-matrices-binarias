import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { FlashlightService } from '../../services/flashlight.service';

@Component({
  selector: 'app-flashlight-button',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="flashlight-button"
      [class.is-active]="flashlight.enabled()"
      [attr.aria-pressed]="flashlight.enabled()"
      [attr.aria-label]="flashlight.enabled() ? 'Desactivar flash' : 'Activar flash'"
      (click)="flashlight.toggle()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M13.2 2 5 13.2h5.4L10.8 22 19 10.8h-5.4L13.2 2Z" />
      </svg>
    </button>

    @if (flashlight.error()) {
      <p class="flashlight-error" role="alert">{{ flashlight.error() }}</p>
    }
  `,
  styles: [`
    :host {
      position: fixed;
      top: max(12px, calc(env(safe-area-inset-top) + 8px));
      right: 12px;
      z-index: 10002;
      display: block;
      pointer-events: none;
    }

    .flashlight-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      min-height: 48px;
      padding: 0;
      color: #fff;
      background: rgba(5, 22, 31, 0.92);
      border: 1px solid var(--color-accent);
      border-radius: 50%;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.32);
      font-family: Roboto, sans-serif;
      pointer-events: auto;
      cursor: pointer;
    }

    .flashlight-button.is-active {
      color: #1a1a1a;
      background: var(--color-accent);
    }

    .flashlight-button:focus-visible {
      outline: 3px solid #fff;
      outline-offset: 3px;
    }

    .flashlight-button svg {
      width: 24px;
      height: 24px;
      fill: currentColor;
    }

    .flashlight-error {
      width: 220px;
      margin: 8px 0 0;
      padding: 10px;
      color: #fff;
      background: rgba(110, 24, 24, 0.95);
      border-radius: 8px;
      font-family: Roboto, sans-serif;
      font-size: 14px;
      line-height: 1.35;
      pointer-events: auto;
    }
  `],
})
export class FlashlightButtonComponent {
  protected readonly flashlight = inject(FlashlightService);
}
