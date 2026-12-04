import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';

interface NavItem {
  readonly label: string;
  readonly route: string;
}

@Component({
  selector: 'app-private-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './private-layout.html',
  styleUrl: './private-layout.scss',
})
export class PrivateLayout {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly usuarioAtual = this.authService.usuarioAtual;
  protected readonly confirmandoSaida = signal(false);

  protected readonly navItems: readonly NavItem[] = [
    { label: 'Início', route: '/app/inicio' },
    { label: 'Despesas', route: '/app/despesas' },
    { label: 'Categorias', route: '/app/categorias' },
    { label: 'Dependentes', route: '/app/dependentes' },
    { label: 'Objetivos', route: '/app/objetivos' },
    { label: 'Rendas', route: '/app/rendas' },
    { label: 'Configurações', route: '/app/configuracoes' },
  ];

  protected abrirConfirmacaoSaida(): void {
    this.confirmandoSaida.set(true);
  }

  protected cancelarSaida(): void {
    this.confirmandoSaida.set(false);
  }

  protected confirmarSaida(): void {
    this.confirmandoSaida.set(false);
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
