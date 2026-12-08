import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Usuario } from '../../core/models';
import { AtualizarPerfilRequest } from './models/perfil.model';
import { Perfil } from './perfil';
import { PerfilService } from './services/perfil.service';

const USUARIO_INICIAL: Usuario = {
  idUsuario: '00000000-0000-0000-0000-000000000001',
  nomeUsuario: 'Ana',
  sobrenomeUsuario: 'Souza',
  emailUsuario: 'ana.souza@budgeit.com',
  emailVerificado: true,
  dataCriacao: '2026-10-01T00:00:00.000Z',
  dataNascimento: '1996-03-15',
  genero: 'FEMININO',
  estadoCivil: null,
  celular: null,
  uf: null,
  cidade: null,
};

describe('Perfil', () => {
  const usuarioSignal = signal<Usuario | null>(USUARIO_INICIAL);

  let perfilServiceMock: {
    usuarioAtual: ReturnType<typeof usuarioSignal.asReadonly>;
    atualizarPerfil: ReturnType<typeof vi.fn>;
    listarCidadesPorUf: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    usuarioSignal.set({ ...USUARIO_INICIAL });

    perfilServiceMock = {
      usuarioAtual: usuarioSignal.asReadonly(),
      atualizarPerfil: vi.fn((payload: AtualizarPerfilRequest) => {
        const atualizado: Usuario = {
          ...USUARIO_INICIAL,
          ...payload,
        };
        usuarioSignal.set(atualizado);
        return of(atualizado);
      }),
      listarCidadesPorUf: vi.fn().mockReturnValue(of(['Fortaleza', 'Maracanaú'])),
    };

    await TestBed.configureTestingModule({
      imports: [Perfil],
      providers: [{ provide: PerfilService, useValue: perfilServiceMock }],
    }).compileComponents();
  });

  it('deve renderizar card de identificação, aviso de pendências (RF16) e campos somente leitura', () => {
    const fixture = TestBed.createComponent(Perfil);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Meu Perfil');
    expect(el.querySelector('.avatar')?.textContent?.trim()).toBe('AS');
    expect(el.querySelector('.nome-completo')?.textContent?.trim()).toBe('Ana Souza');
    expect(el.textContent).toContain('E-mail verificado');
    expect(el.textContent).toContain('Conta criada em outubro de 2026');
    expect(el.textContent).toContain('Dados complementares pendentes');

    const inputEmail = el.querySelector<HTMLInputElement>('#perfil-email');
    const inputDataCriacao = el.querySelector<HTMLInputElement>('#perfil-data-criacao');
    expect(inputEmail?.readOnly).toBe(true);
    expect(inputEmail?.value).toBe('ana.souza@budgeit.com');
    expect(el.querySelector('#ajuda-perfil-email')?.textContent).toContain(
      'confirmação de segurança'
    );
    expect(inputDataCriacao?.readOnly).toBe(true);
    expect(inputDataCriacao?.value).toBe('01/10/2026');
  });

  it('deve manter botão de salvar desabilitado enquanto o formulário estiver intocado ou inválido', () => {
    const fixture = TestBed.createComponent(Perfil);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const botaoSalvar = el.querySelector<HTMLButtonElement>('button[type="submit"]');
    const inputNome = el.querySelector<HTMLInputElement>('#perfil-nome');

    expect(botaoSalvar?.disabled).toBe(true);

    inputNome!.value = '   ';
    inputNome!.dispatchEvent(new Event('input'));
    inputNome!.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(botaoSalvar?.disabled).toBe(true);
    expect(el.querySelector('#erro-perfil-nome')?.textContent).toContain('Informe seu nome.');

    inputNome!.value = 'Mariana';
    inputNome!.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(botaoSalvar?.disabled).toBe(false);
  });

  it('deve aplicar máscara de telefone, carregar cidades por UF e exigir cidade quando UF for escolhida', () => {
    const fixture = TestBed.createComponent(Perfil);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const inputCelular = el.querySelector<HTMLInputElement>('#perfil-celular')!;
    const selectUf = el.querySelector<HTMLSelectElement>('#perfil-uf')!;
    const selectCidade = el.querySelector<HTMLSelectElement>('#perfil-cidade')!;
    const botaoSalvar = el.querySelector<HTMLButtonElement>('button[type="submit"]')!;

    expect(selectCidade.disabled).toBe(true);

    inputCelular.value = '85999887766';
    inputCelular.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(inputCelular.value).toBe('(85) 99988-7766');

    selectUf.value = 'CE';
    selectUf.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(perfilServiceMock.listarCidadesPorUf).toHaveBeenCalledWith('CE');
    expect(selectCidade.disabled).toBe(false);
    expect(botaoSalvar.disabled).toBe(true);

    selectCidade.value = 'Fortaleza';
    selectCidade.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(botaoSalvar.disabled).toBe(false);
  });

  it('deve salvar alterações válidas, atualizar resumo reativamente e exibir alerta de sucesso', () => {
    const fixture = TestBed.createComponent(Perfil);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const inputNome = el.querySelector<HTMLInputElement>('#perfil-nome')!;
    const selectEstadoCivil = el.querySelector<HTMLSelectElement>('#perfil-estado-civil')!;
    const inputCelular = el.querySelector<HTMLInputElement>('#perfil-celular')!;
    const selectUf = el.querySelector<HTMLSelectElement>('#perfil-uf')!;
    const selectCidade = el.querySelector<HTMLSelectElement>('#perfil-cidade')!;
    const form = el.querySelector<HTMLFormElement>('form')!;

    inputNome.value = 'Mariana';
    inputNome.dispatchEvent(new Event('input'));

    selectEstadoCivil.value = 'SOLTEIRO';
    selectEstadoCivil.dispatchEvent(new Event('change'));

    inputCelular.value = '85999887766';
    inputCelular.dispatchEvent(new Event('input'));

    selectUf.value = 'CE';
    selectUf.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    selectCidade.value = 'Fortaleza';
    selectCidade.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(perfilServiceMock.atualizarPerfil).toHaveBeenCalledWith({
      nomeUsuario: 'Mariana',
      sobrenomeUsuario: 'Souza',
      dataNascimento: '1996-03-15',
      genero: 'FEMININO',
      estadoCivil: 'SOLTEIRO',
      celular: '(85) 99988-7766',
      uf: 'CE',
      cidade: 'Fortaleza',
    });

    expect(el.querySelector('.banner--sucesso')?.textContent).toContain(
      'Alterações salvas com sucesso.'
    );
    expect(el.querySelector('.nome-completo')?.textContent?.trim()).toBe('Mariana Souza');
    expect(el.querySelector('.avatar')?.textContent?.trim()).toBe('MS');
    expect(el.textContent).toContain('Cadastro completo');
    expect(el.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
  });

  it('deve descartar alterações restaurando o estado atual do usuário', () => {
    const fixture = TestBed.createComponent(Perfil);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const inputNome = el.querySelector<HTMLInputElement>('#perfil-nome')!;
    const botaoDescartar = el.querySelector<HTMLButtonElement>('.btn-secondary')!;

    expect(botaoDescartar.disabled).toBe(true);

    inputNome.value = 'Nome Alterado';
    inputNome.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(botaoDescartar.disabled).toBe(false);

    botaoDescartar.click();
    fixture.detectChanges();

    expect(inputNome.value).toBe('Ana');
    expect(botaoDescartar.disabled).toBe(true);
  });

  it('deve exibir alerta de erro quando o serviço falhar ao salvar', () => {
    perfilServiceMock.atualizarPerfil.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { mensagem: 'Erro ao atualizar perfil.' },
          })
      )
    );

    const fixture = TestBed.createComponent(Perfil);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const inputNome = el.querySelector<HTMLInputElement>('#perfil-nome')!;
    const form = el.querySelector<HTMLFormElement>('form')!;

    inputNome.value = 'Mariana';
    inputNome.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(el.querySelector('.banner--erro')?.textContent).toContain('Erro ao atualizar perfil.');
  });
});
