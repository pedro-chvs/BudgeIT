<h1 align="center">💸 BudgeIT</h1>
<p align="center"><i>Plataforma de controle de gastos pessoais e familiares</i></p>

## _Índice_ | 📑

- [Sobre o projeto](#sobre-o-projeto--)
- [Funcionalidades](#funcionalidades--)
- [Tecnologias](#tecnologias--)
- [O site](#o-site--)
- [Estrutura do projeto](#estrutura-do-projeto--)
- [Como executar](#como-executar--)
- [Equipe](#conheça-nosso-time-equipe-bugit--)

---

## Sobre o projeto | 💰

O BudgeIT é uma plataforma web criada para ajudar pessoas a organizarem suas finanças pessoais e familiares, de forma simples e visual. Com ele, o usuário enxerga com clareza para onde seu dinheiro está indo e identifica pontos de economia para alcançar uma meta financeira.

Sabemos que controlar gastos exige disciplina. Por isso, o BudgeIT pede que cada despesa seja registrada com uma nota e classificada como **essencial** ou **não essencial**, e permite atribuir gastos a dependentes e animais de estimação, que também fazem parte do orçamento da família.

A aplicação foi desenvolvida utilizando Java com Spring Boot no backend e Angular com TypeScript no frontend. O usuário define sua renda, sua meta de economia e seus limites de gastos, e o sistema acompanha o saldo do mês, alerta quando um teto é atingido e mostra quanto foi poupado.

O público-alvo são pessoas físicas que buscam gestão e controle das suas finanças, com foco em disciplina financeira e alcance de metas de poupança.

> O BudgeIT não se conecta a contas bancárias: todos os gastos são lançados manualmente pelo próprio usuário.

> Projeto da disciplina de Programação Orientada a Objetos, do curso de Bacharelado em Ciência da Computação do IFCE – Campus Maracanaú (professor Igor Rafael Silva Valente).

---

## Funcionalidades | ✅

- Cadastro com confirmação de e-mail, login e mudança de senha
- Perfil financeiro (renda mensal, meta de economia e teto de gastos)
- Registro de despesas com valor, data, categoria, tags, nota e classificação essencial ou não essencial
- Categorias padrão e personalizadas, cada uma com seu teto mensal
- Cadastro de dependentes e pets, para atribuir despesas a eles
- Alerta (com confirmação) quando um teto de gastos é atingido ou ultrapassado
- Cálculo do saldo disponível e do valor poupado no mês
- Histórico mensal de despesas com filtros (mês, pessoa ou pet, categoria, classificação e tag)
- Balanço mensal de gastos essenciais e não essenciais
- Objetivos financeiros, com valor guardado e prazo

---

## Tecnologias | 🌐

<div align="center">

| Setor | Tecnologia |
| :---: | :---: |
| Front-end | ![Angular](https://img.shields.io/badge/ANGULAR-DD0031?style=for-the-badge&logo=angular&logoColor=white) ![TypeScript](https://img.shields.io/badge/TYPESCRIPT-3178C6?style=for-the-badge&logo=typescript&logoColor=white) |
| Back-end | ![Spring](https://img.shields.io/badge/SPRING-6DB33F?style=for-the-badge&logo=spring&logoColor=white) ![Java](https://img.shields.io/badge/JAVA-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white) |
| Segurança | ![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white) |
| Banco de dados | ![PostgreSQL](https://img.shields.io/badge/POSTGRESQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white) |
| Infraestrutura | ![Docker](https://img.shields.io/badge/DOCKER-2496ED?style=for-the-badge&logo=docker&logoColor=white) |
| Design | ![Figma](https://img.shields.io/badge/FIGMA-0D99FF?style=for-the-badge&logo=figma&logoColor=white) |

</div>

### Versões (todos os integrantes usam as mesmas)

| Ferramenta | Versão |
| --- | --- |
| Java (JDK) | 25 (LTS) |
| Spring Boot | 4.1.x (patch mais recente, sem RC/SNAPSHOT) |
| Node.js | 24 (LTS), a partir da 24.15.0 |
| Angular / Angular CLI | 22.x |
| PostgreSQL | 18 (via Docker) |
| Docker Desktop | versão estável atual |

Para conferir: `java -version`, `node -v`, `ng version`, `docker --version`.
O Maven não precisa estar instalado: o projeto traz o `mvnw`.

---

## O site | 🖥️

As telas foram planejadas em protótipos de baixa fidelidade no [Figma](https://www.figma.com/design/LTNmfP9urS3NhJ439qtGOX/Prot%C3%B3tipos-de-Biaxa-Fidelidade-BudgeIT?t=hgGzsnYIuO8TxYD8-1):

- **Home (deslogada)**, **Login** e **Cadastro** (etapa 1, confirmação de e-mail e etapa 2)
- **Mudança de senha**
- **Completar perfil** (4 passos)
- **Dashboard:** Início, Despesas, Categorias, Dependentes, Objetivos e Configurações
- **Perfil** e **Saída**

<!-- Quando as telas estiverem prontas, adicione prints aqui:
![Dashboard](docs/img/dashboard.png) -->

---

## Estrutura do projeto | 📁

```
BudgeIT/
├── backend/             # API em Java + Spring Boot (Maven)
├── frontend/            # Aplicação Angular + TypeScript
├── docs/                # PRJ2 (requisitos), PRJ3 (protótipos), PRJ4 (diagramas) e contrato da API
└── docker-compose.yml   # Banco PostgreSQL local
```

**Nomes no código:** o domínio é em português (`Usuario`, `Despesa`, `Categoria`...) e as camadas em inglês (`UsuarioController`, `UsuarioService`, `UsuarioRepository`). O pacote base do backend é `br.edu.ifce.budgeit`.

---

## Como executar | 💻

```bash
# Clonar o repositório
$ git clone https://github.com/pedro-chvs/BudgeIT
$ cd BudgeIT

# 1. Banco de dados (na raiz do projeto)
$ docker compose up -d

# 2. Backend (em outro terminal)
$ cd backend
$ ./mvnw spring-boot:run          # Windows: mvnw.cmd spring-boot:run

# 3. Frontend (em outro terminal)
$ cd frontend
$ npm install                     # só na primeira vez
$ ng serve

# Acessar
# Backend:  http://localhost:8080
# Frontend: http://localhost:4200
```

---

## _Conheça nosso time: Equipe BugIT_ | 👥

<div align="center">

| Nome | Função |
| :---: | :---: |
| Mariana Silva de Holanda | Líder Front-End |
| Pedro Chaves da Silva Sousa | Líder Back-End |
| Maria Gabriele da Silva Dantas | Back-End |
| Maria Iara de Oliveira Costa | Front-End |

</div>
