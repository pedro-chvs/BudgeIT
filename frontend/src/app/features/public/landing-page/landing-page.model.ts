export type IdSecaoLanding = 'funcionalidades' | 'como-utilizar' | 'sobre-nos' | 'ajuda';

export type TipoDocumentoInstitucional = 'termos' | 'privacidade';

export interface SecaoAncora {
  readonly id: IdSecaoLanding;
  readonly rotulo: string;
}

export interface PilarPlataforma {
  readonly id: string;
  readonly selo: string;
  readonly titulo: string;
  readonly descricao: string;
}

export interface PassoUso {
  readonly numero: string;
  readonly titulo: string;
  readonly descricao: string;
}

export interface DuvidaFrequente {
  readonly id: string;
  readonly pergunta: string;
  readonly resposta: string;
}

export interface DocumentoInstitucional {
  readonly tipo: TipoDocumentoInstitucional;
  readonly titulo: string;
  readonly paragrafos: readonly string[];
}

export const ROTA_DASHBOARD = '/app/inicio';
export const ROTA_DESPESAS = '/app/despesas';
export const ROTA_LOGIN = '/login';
export const ROTA_CADASTRO = '/cadastro';
export const EMAIL_SUPORTE = 'contato@budgeit.com.br';
export const ANO_COPYRIGHT = 2026;

export const SECOES_NAVEGACAO: readonly SecaoAncora[] = [
  { id: 'funcionalidades', rotulo: 'Funcionalidades' },
  { id: 'como-utilizar', rotulo: 'Como utilizar o BudgeIT' },
  { id: 'sobre-nos', rotulo: 'Sobre nós' },
  { id: 'ajuda', rotulo: 'Ajuda' },
];

export const PILARES_PLATAFORMA: readonly PilarPlataforma[] = [
  {
    id: 'classificacao',
    selo: 'Consciência financeira',
    titulo: 'Essencial vs. Não Essencial',
    descricao:
      'Classifique cada despesa de forma fechada, registre uma observação contextual obrigatória e use tags para enxergar para onde seu dinheiro vai.',
  },
  {
    id: 'tetos',
    selo: 'Controle preventivo',
    titulo: 'Tetos e alertas em tempo real',
    descricao:
      'Defina sua meta de economia, acompanhe o teto global recomendado e limites por categoria com avisos antes de ultrapassar e projeção de regularização.',
  },
  {
    id: 'familia-pets',
    selo: 'Visão completa',
    titulo: 'Família e pets no mesmo lugar',
    descricao:
      'Atribua despesas a dependentes e animais de estimação e mantenha os gastos fixos mensais organizados de forma informativa, sem distorcer seu saldo.',
  },
  {
    id: 'objetivos',
    selo: 'Foco em resultados',
    titulo: 'Objetivos e poupado livre',
    descricao:
      'Acompanhe o valor poupado em cada mês, distribua seu poupado livre entre diferentes objetivos e mantenha em destaque o seu objetivo final.',
  },
];

export const PASSOS_COMO_UTILIZAR: readonly PassoUso[] = [
  {
    numero: '01',
    titulo: 'Crie e confirme sua conta',
    descricao:
      'Faça o cadastro em duas etapas com confirmação de e-mail por código de 6 dígitos para proteger o acesso aos seus dados.',
  },
  {
    numero: '02',
    titulo: 'Complete seu perfil financeiro',
    descricao:
      'Informe sua renda fixa ou variável, registre gastos fixos, adicione dependentes ou pets e defina seu primeiro objetivo financeiro.',
  },
  {
    numero: '03',
    titulo: 'Registre rendas e despesas manualmente',
    descricao:
      'Lance seus gastos nas categorias padrão ou personalizadas, sempre com classificação Essencial ou Não Essencial, observação e tags.',
  },
  {
    numero: '04',
    titulo: 'Acompanhe resumos e alcance suas metas',
    descricao:
      'Visualize seu saldo disponível, o encerramento mensal automático e direcione o poupado livre para realizar seu objetivo final.',
  },
];

export const DUVIDAS_FREQUENTES: readonly DuvidaFrequente[] = [
  {
    id: 'conexao-bancaria',
    pergunta: 'O BudgeIT se conecta à minha conta bancária?',
    resposta:
      'Não. Por decisão de escopo e privacidade, o BudgeIT não solicita credenciais bancárias nem realiza integrações automáticas. Todos os lançamentos são feitos manualmente por você.',
  },
  {
    id: 'tipo-renda',
    pergunta: 'Qual a diferença entre renda fixa e renda variável?',
    resposta:
      'Na renda fixa, a renda mensal do perfil soma-se às rendas extras lançadas no mês. Na renda variável, a renda do mês considera apenas os valores lançados, enquanto o valor do perfil serve de estimativa para o teto recomendado.',
  },
  {
    id: 'teto-global',
    pergunta: 'Como funciona o teto de gastos global recomendado?',
    resposta:
      'O sistema calcula o teto recomendado subtraindo sua meta de economia mensal da sua renda mensal. Você pode ajustar esse limite sempre que precisar em Configurações.',
  },
  {
    id: 'dependentes-pets',
    pergunta: 'Posso registrar despesas para familiares e animais de estimação?',
    resposta:
      'Sim. Você pode cadastrar dependentes pessoas e pets, alocar despesas específicas a cada um deles e acompanhar seus gastos fixos mensais de maneira informativa.',
  },
];

export const DOCUMENTOS_INSTITUCIONAIS: Readonly<
  Record<TipoDocumentoInstitucional, DocumentoInstitucional>
> = {
  termos: {
    tipo: 'termos',
    titulo: 'Termos de uso',
    paragrafos: [
      'O BudgeIT é uma plataforma web voltada à organização pessoal e familiar de receitas, despesas, tetos de gastos e objetivos financeiros, desenvolvida no âmbito acadêmico do IFCE Campus Maracanaú.',
      'Todos os lançamentos são inseridos manualmente pelo próprio titular da conta, que é responsável pela veracidade das informações registradas e pelo uso das projeções como apoio à disciplina financeira.',
      'A conta é individual, sem compartilhamento com terceiros ou conexão com instituições financeiras, podendo ser encerrada e ter seus dados removidos mediante confirmação do usuário.',
    ],
  },
  privacidade: {
    tipo: 'privacidade',
    titulo: 'Política de privacidade',
    paragrafos: [
      'Os dados cadastrais e financeiros informados no BudgeIT são utilizados exclusivamente para calcular saldos, tetos, resumos mensais e progresso dos objetivos do próprio usuário autenticado.',
      'O BudgeIT não solicita senhas bancárias, números de cartão ou acesso a contas em bancos. O acesso à plataforma é protegido por confirmação de e-mail e autenticação por token.',
      'Em caso de dúvidas sobre privacidade ou suporte à conta, entre em contato pelo e-mail contato@budgeit.com.br.',
    ],
  },
};
