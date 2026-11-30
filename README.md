# SprintiLife — PMO Pessoal

Sistema full-stack de gestão pessoal de projetos com trava de foco e **Secretário PMO por Inteligência Artificial**, construído para transformar ideias soltas em execução semanal previsível.

---

## Visão Geral

Muitas pessoas acumulam dezenas de projetos paralelos ("paralisia por excesso de ideias") e acabam não concluindo nenhum. O **SprintiLife** aplica princípios de **PMBOK enxuto** combinados com uma trava rígida de foco (**`WIP <= 3`**):

- Apenas **3 projetos podem ficar ativos** simultaneamente (regra validada no backend).
- Outras ideias ficam estacionadas na **Lista de Hibernação**, prontas para promoção quando uma vaga de foco abrir.
- Uma **Sprint Semanal** limita a execução imediata a **no máximo 5 microtarefas**, integrando saúde física e controle financeiro no mesmo painel.

---

## Arquitetura & Stack

```text
+-----------------------------------+          HTTP / REST (JSON + Bearer)          +-----------------------------------+
|      Frontend (Cloudflare Pages)  | <-------------------------------------------> |       Backend API (Render)        |
|   React 18 + Vite + Tailwind CSS  |                                               |   Python 3.11 + Flask + Gunicorn  |
+-----------------------------------+                                               +-----------------+-----------------+
                                                                                                      |
                                                                            +-------------------------+-------------------------+
                                                                            |                                                   |
                                                                            v                                                   v
                                                        +-----------------------------------+               +-----------------------------------+
                                                        |       PostgreSQL (Neon)           |               |    Google GenAI SDK (Gemini)      |
                                                        |   SQLAlchemy 2 + psycopg2-binary  |               |  Pydantic Structured Outputs      |
                                                        +-----------------------------------+               +-----------------------------------+
```

- **Frontend:** React, Vite, Tailwind CSS v4, Lucide Icons (tema Claro/Escuro, loading de cold start e UX minimalista).
- **Backend:** Python, Flask, Flask-SQLAlchemy, Flask-CORS, Gunicorn, Pytest.
- **Banco de Dados:** PostgreSQL serverless no **Neon**.
- **IA:** `google-genai` + Pydantic (`ProjectBlueprint` e `WeeklyReview`) com plano de contingência determinístico (`fallback`) caso a API esteja indisponível.

---

## Funcionalidades v1.0

- **Trava de Foco (`WIP <= 3`):** Criação e promoção de projetos ativos bloqueadas no backend (`400 Bad Request`) ao atingir 3 projetos `ACTIVE`.
- **Sprint Semanal (`<= 5` tarefas):** Seleção das microtarefas prioritárias da semana com checklist de conclusão.
- **Gerador de EAP com IA (`POST /api/ai/decompose`):** Decompõe uma ideia em Termo de Abertura (objetivo, prazo, DoD), 5 a 7 microtarefas (0.5h–2.0h) e 2 riscos com mitigação usando Structured Outputs.
- **Revisão Semanal por IA (`GET /api/ai/review`):** Analisa projetos parados, orçamento mensal e treinos, gerando resumo, até 3 alertas objetivos e 3 próximas ações.
- **Gestão Completa de Projetos (EAP e Riscos):** Termo de Abertura, checklist de tarefas, registro de riscos, conclusão ou hibernação.
- **Rastreador de Treinos e Orçamento Mensal:** Controle semanal de academia (`0..4`) + atletismo, termômetro financeiro vs. teto configurado (padrão R$ 150,00) e card de próxima experiência.
- **Seed Idempotente (`POST /api/seed`):** Popula 3 projetos ativos + 3 ideias em hibernação no primeiro uso.

---

## Como Rodar Localmente

### 1. Pré-requisitos
- Python 3.11+
- Node.js 20+ e npm
- Banco PostgreSQL (ex: Neon) e chave da API Gemini (`GEMINI_API_KEY`)

### 2. Variáveis de Ambiente

Crie `backend/.env`:

```env
DATABASE_URL=postgresql://usuario:senha@host-neon/neondb?sslmode=require
API_TOKEN=seu-token-secreto-aqui
GEMINI_API_KEY=sua-chave-gemini-aqui
GEMINI_MODEL=gemini-3.8-flash
FRONTEND_URL=http://localhost:5173
```

Crie `frontend/.env`:

```env
VITE_API_URL=http://127.0.0.1:5000/api
VITE_API_TOKEN=seu-token-secreto-aqui
```

### 3. Backend (`/backend`)

```bash
cd backend
python -m venv venv

# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Linux/macOS:
# source venv/bin/activate

pip install -r requirements.txt
python run.py
```

Para executar a suíte de testes automatizados (isolada em SQLite em memória):

```bash
pytest -v
```

Comando de produção (Render / Linux):

```bash
gunicorn "app:create_app()"
```

### 4. Frontend (`/frontend`)

```bash
cd frontend
npm install
npm run dev
```

Acesse `http://localhost:5173` no navegador.

---

## Roadmap v2.0

- **Autenticação multiusuário com OAuth** (Google / GitHub) substituindo o token estático único.
- **Notificações automáticas via GitHub Actions / Telegram** com lembretes da Sprint semanal e revisão automática aos domingos.
- **Gráficos de evolução** (taxa de conclusão de sprints, histórico de treinos e tendência mensal de gastos).
