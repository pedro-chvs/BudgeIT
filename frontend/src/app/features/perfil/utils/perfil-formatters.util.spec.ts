import { HttpErrorResponse } from '@angular/common/http';
import { FormControl } from '@angular/forms';
import { Usuario } from '../../../core/models';
import {
  aplicarMascaraTelefoneNacional,
  avaliarStatusCadastral,
  dataNascimentoIsoValidator,
  extrairMensagemErroPerfil,
  formatarDataCurtaPtBr,
  formatarMesAnoCriacao,
  MENSAGEM_ERRO_CONEXAO_PERFIL,
  MENSAGEM_ERRO_PADRAO_PERFIL,
  normalizarDataParaInput,
  obterIniciaisUsuario,
  telefoneNacionalOpcionalValidator,
} from './perfil-formatters.util';

describe('perfil-formatters.util', () => {
  it('deve calcular iniciais do usuário com fallbacks adequados', () => {
    expect(obterIniciaisUsuario('Ana', 'Souza')).toBe('AS');
    expect(obterIniciaisUsuario('  marcos ', '  lima ')).toBe('ML');
    expect(obterIniciaisUsuario('Ana', '')).toBe('AN');
    expect(obterIniciaisUsuario('', '', 'demo@budgeit.com')).toBe('D');
    expect(obterIniciaisUsuario('', '', '')).toBe('U');
  });

  it('deve aplicar máscara de telefone nacional para 10 e 11 dígitos', () => {
    expect(aplicarMascaraTelefoneNacional('')).toBe('');
    expect(aplicarMascaraTelefoneNacional('85')).toBe('(85');
    expect(aplicarMascaraTelefoneNacional('859912')).toBe('(85) 9912');
    expect(aplicarMascaraTelefoneNacional('8532221100')).toBe('(85) 3222-1100');
    expect(aplicarMascaraTelefoneNacional('85999887766')).toBe('(85) 99988-7766');
    expect(aplicarMascaraTelefoneNacional('85999887766999')).toBe('(85) 99988-7766');
  });

  it('deve validar telefone opcional permitindo vazio ou 10/11 dígitos', () => {
    expect(telefoneNacionalOpcionalValidator(new FormControl(''))).toBeNull();
    expect(telefoneNacionalOpcionalValidator(new FormControl('   '))).toBeNull();
    expect(telefoneNacionalOpcionalValidator(new FormControl('(85) 3222-1100'))).toBeNull();
    expect(telefoneNacionalOpcionalValidator(new FormControl('(85) 99988-7766'))).toBeNull();
    expect(telefoneNacionalOpcionalValidator(new FormControl('(85) 9998'))).toEqual({
      telefoneInvalido: true,
    });
  });

  it('deve validar data de nascimento ISO (obrigatória, válida no calendário e não futura)', () => {
    expect(dataNascimentoIsoValidator(new FormControl(''))).toEqual({ required: true });
    expect(dataNascimentoIsoValidator(new FormControl('1996-03-15'))).toBeNull();
    expect(dataNascimentoIsoValidator(new FormControl('1899-12-31'))).toEqual({
      dataInvalida: true,
    });
    expect(dataNascimentoIsoValidator(new FormControl('2024-02-30'))).toEqual({
      dataInvalida: true,
    });

    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    const amanhaIso = `${amanha.getFullYear()}-${String(amanha.getMonth() + 1).padStart(2, '0')}-${String(
      amanha.getDate()
    ).padStart(2, '0')}`;
    expect(dataNascimentoIsoValidator(new FormControl(amanhaIso))).toEqual({
      dataFutura: true,
    });
  });

  it('deve normalizar e formatar datas ISO sem deslocamento de fuso horário', () => {
    expect(normalizarDataParaInput('1998-05-14T12:00:00.000Z')).toBe('1998-05-14');
    expect(normalizarDataParaInput(null)).toBe('');
    expect(formatarDataCurtaPtBr('2026-01-01T00:00:00.000Z')).toBe('01/01/2026');
    expect(formatarDataCurtaPtBr(null)).toBe('Não informada');
    expect(formatarMesAnoCriacao('2026-10-01T00:00:00.000Z')).toBe('Conta criada em outubro de 2026');
  });

  it('deve avaliar pendências cadastrais complementares (RF16)', () => {
    const base: Usuario = {
      idUsuario: 'u1',
      nomeUsuario: 'Ana',
      sobrenomeUsuario: 'Souza',
      emailUsuario: 'ana@budgeit.com',
      emailVerificado: true,
      dataCriacao: '2026-01-01T00:00:00.000Z',
      dataNascimento: '1996-03-15',
      genero: 'FEMININO',
    };

    expect(avaliarStatusCadastral(base)).toEqual({
      completo: false,
      camposPendentes: ['Estado civil', 'Celular', 'UF', 'Cidade'],
    });

    expect(
      avaliarStatusCadastral({
        ...base,
        estadoCivil: 'SOLTEIRO',
        celular: '(85) 99999-0000',
        uf: 'CE',
        cidade: 'Fortaleza',
      })
    ).toEqual({
      completo: true,
      camposPendentes: [],
    });
  });

  it('deve extrair mensagens de erro HTTP com segurança', () => {
    expect(
      extrairMensagemErroPerfil(new HttpErrorResponse({ status: 0, statusText: 'Unknown' }))
    ).toBe(MENSAGEM_ERRO_CONEXAO_PERFIL);

    expect(
      extrairMensagemErroPerfil(
        new HttpErrorResponse({
          status: 400,
          error: { mensagem: 'Nome inválido.' },
        })
      )
    ).toBe('Nome inválido.');

    expect(extrairMensagemErroPerfil(new Error('falha'))).toBe(MENSAGEM_ERRO_PADRAO_PERFIL);
  });
});
