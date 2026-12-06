import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Renda } from '../../core/models/renda.model';
import {
  RendaService,
  RendasMesResumo,
  calcularRendaTotalDoMes,
} from '../../core/services/renda.service';
import { Rendas } from './rendas';

registerLocaleData(localePt);

describe('Rendas (F-08)', () => {
  let fixture: ComponentFixture<Rendas>;
  let component: Rendas;
  let rendaServiceMock: {
    listarPorMes: ReturnType<typeof vi.fn>;
    criar: ReturnType<typeof vi.fn>;
    atualizar: ReturnType<typeof vi.fn>;
    excluir: ReturnType<typeof vi.fn>;
  };

  const rendasMock: Renda[] = [
    {
      idRenda: 'r-1',
      descricaoRenda: 'Freela Angular',
      valorRenda: 1500,
      dataRenda: '2026-12-10',
      tipoRenda: 'FREELANCE',
    },
    {
      idRenda: 'r-2',
      descricaoRenda: 'Dividendos FIIs',
      valorRenda: 300,
      dataRenda: '2026-12-05',
      tipoRenda: 'INVESTIMENTO',
    },
  ];

  const resumoFixaMock: RendasMesResumo = {
    mesReferencia: '2026-12',
    perfil: {
      idPerfil: 'p-1',
      tipoRenda: 'FIXA',
      rendaMensal: 4000,
      gastosFixosMensais: 1500,
      metaEconomiaMensal: 800,
      tetoGastosGlobal: 3200,
    },
    rendas: rendasMock,
    totalLancadoNoMes: 1800,
    rendaTotalDoMes: 5800,
  };

  beforeEach(async () => {
    rendaServiceMock = {
      listarPorMes: vi.fn().mockReturnValue(of(resumoFixaMock)),
      criar: vi.fn().mockReturnValue(
        of({
          idRenda: 'r-3',
          descricaoRenda: 'Bônus',
          valorRenda: 500,
          dataRenda: '2026-12-15',
          tipoRenda: 'SALARIO',
        })
      ),
      atualizar: vi.fn().mockReturnValue(of(rendasMock[0])),
      excluir: vi.fn().mockReturnValue(of(undefined)),
    };

    await TestBed.configureTestingModule({
      imports: [Rendas],
      providers: [{ provide: RendaService, useValue: rendaServiceMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(Rendas);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve calcular corretamente a renda do mês conforme RD04 (fixa vs variável)', () => {
    expect(calcularRendaTotalDoMes('FIXA', 4000, rendasMock)).toBe(5800);
    expect(calcularRendaTotalDoMes('VARIAVEL', 4000, rendasMock)).toBe(1800);
  });

  it('deve renderizar os lançamentos do mês na tabela', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Freela Angular');
    expect(compiled.textContent).toContain('Dividendos FIIs');
  });

  it('deve cadastrar uma nova renda quando o formulário for válido', () => {
    component['rendaForm'].setValue({
      descricaoRenda: 'Bônus anual',
      valorRenda: 500,
      dataRenda: '2026-12-15',
      tipoRenda: 'SALARIO',
    });

    component['onSalvarRenda']();

    expect(rendaServiceMock.criar).toHaveBeenCalledWith({
      descricaoRenda: 'Bônus anual',
      valorRenda: 500,
      dataRenda: '2026-12-15',
      tipoRenda: 'SALARIO',
    });
  });

  it('deve preencher o formulário ao iniciar edição e chamar atualizar ao salvar', () => {
    component['iniciarEdicao'](rendasMock[0]);
    expect(component['rendaEmEdicao']()?.idRenda).toBe('r-1');

    component['rendaForm'].patchValue({ valorRenda: 1750 });
    component['onSalvarRenda']();

    expect(rendaServiceMock.atualizar).toHaveBeenCalledWith(
      'r-1',
      expect.objectContaining({ valorRenda: 1750 })
    );
  });

  it('deve excluir uma renda após confirmação', () => {
    component['confirmarExclusao'](rendasMock[0]);
    component['executarExclusao'](rendasMock[0]);

    expect(rendaServiceMock.excluir).toHaveBeenCalledWith('r-1');
  });
});