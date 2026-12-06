import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-auth-split-layout',
  templateUrl: './auth-split-layout.html',
  styleUrl: './auth-split-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthSplitLayout {
  readonly labelledBy = input<string | null>(null);
  readonly cardNotice = input<string | null>(null);
}
