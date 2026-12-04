import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-screen-placeholder',
  templateUrl: './screen-placeholder.html',
  styleUrl: './screen-placeholder.scss',
})
export class ScreenPlaceholder {
  private readonly route = inject(ActivatedRoute);

  protected readonly titulo = (this.route.snapshot.data['title'] as string | undefined) ?? 'Tela';
  protected readonly descricao =
    (this.route.snapshot.data['description'] as string | undefined) ??
    'Estrutura preparada para implementação da tela.';
}
