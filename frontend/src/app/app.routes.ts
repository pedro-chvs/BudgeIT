import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { PrivateLayout } from './core/layout/private-layout/private-layout';
import { PublicLayout } from './core/layout/public-layout/public-layout';

const loadPlaceholder = () =>
  import('./shared/components/screen-placeholder/screen-placeholder').then(
    (m) => m.ScreenPlaceholder
  );

export const routes: Routes = [
  {
    path: '',
    component: PublicLayout,
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Home Deslogada',
          description: 'Apresentação pública do BudgeIT (PRJ3).',
        },
      },
      {
        path: 'login',
        canActivate: [guestGuard],
        title: 'Entrar | BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Login',
          description: 'Autenticação de usuário com JWT (RF14).',
        },
      },
      {
        path: 'cadastro',
        canActivate: [guestGuard],
        title: 'Criar conta | BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Cadastro — Etapa 1',
          description: 'Dados iniciais do cadastro (RF13).',
        },
      },
      {
        path: 'cadastro/confirmar-email',
        canActivate: [guestGuard],
        title: 'Confirmar e-mail | BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Confirmação de E-mail',
          description: 'Validação do código de ativação de 6 dígitos (RF13).',
        },
      },
      {
        path: 'cadastro/etapa-2',
        canActivate: [guestGuard],
        title: 'Definir senha | BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Cadastro — Etapa 2',
          description: 'Definição de senha e finalização da conta (RF13).',
        },
      },
      {
        path: 'redefinir-senha',
        title: 'Mudança de senha | BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Mudança de Senha',
          description: 'Solicitação e redefinição de senha via link temporário (RF15).',
        },
      },
      {
        path: 'redefinir-senha/link-expirado',
        title: 'Link expirado | BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Link expirado',
          description: 'Aviso de link inválido ou expirado para redefinição de senha (RF15).',
        },
      },
    ],
  },
  {
    path: 'onboarding',
    canActivate: [authGuard],
    title: 'Completar perfil | BudgeIT',
    loadComponent: loadPlaceholder,
    data: {
      title: 'Completar Perfil (4 passos)',
      description: 'Dados principais, sua renda, seus gastos e dependentes e seu objetivo (RF16).',
    },
  },
  {
    path: 'app',
    component: PrivateLayout,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'inicio',
      },
      {
        path: 'inicio',
        title: 'Início | BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Início',
          description: 'Resumo mensal, saldo disponível, poupado e balanço essencial/não essencial.',
        },
      },
      {
        path: 'despesas',
        title: 'Despesas | BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Despesas',
          description: 'Registro, extrato e filtros de despesas (RF07, RF09, RF11, RNF04).',
        },
      },
      {
        path: 'categorias',
        title: 'Categorias | BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Categorias',
          description: 'Categorias padrão, personalizadas e tetos mensais (RF03, RF09).',
        },
      },
      {
        path: 'dependentes',
        title: 'Dependentes | BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Dependentes',
          description: 'Gestão de dependentes pessoas e pets e gastos fixos informativos (RD06).',
        },
      },
      {
        path: 'objetivos',
        title: 'Objetivos | BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Objetivos',
          description: 'Metas financeiras, poupado livre e objetivo final (RD07, RD08).',
        },
      },
      {
        path: 'rendas',
        title: 'Rendas | BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Rendas',
          description: 'Lançamento e acompanhamento de rendas do mês (RD04).',
        },
      },
      {
        path: 'configuracoes',
        title: 'Configurações | BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Configurações',
          description: 'Perfil financeiro, teto global, segurança e preferências.',
        },
      },
      {
        path: 'perfil',
        title: 'Perfil | BudgeIT',
        loadComponent: loadPlaceholder,
        data: {
          title: 'Perfil',
          description: 'Dados pessoais e pendências de cadastro do usuário.',
        },
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
