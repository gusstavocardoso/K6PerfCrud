# API CRUD Otimizada & Testes de Performance com k6

Este projeto consiste em uma API CRUD de produtos construída com **Node.js (Fastify)** e **SQLite**, especialmente otimizada para lidar com alta concorrência e ser utilizada como alvo em testes de performance de APIs. O projeto também inclui cenários de testes estruturados com a ferramenta de carga **k6**.

## 🛠️ Tecnologias e Decisões de Arquitetura

* **Fastify**: Escolhido por sua performance superior (capaz de lidar com 2 a 3x mais requisições por segundo que o Express) e sistema de schemas de validação extremamente rápido com base em AJV.
* **SQLite (Modo WAL)**: Oferece persistência local completa sem necessidade de instalar servidores de banco (zero setup). Para suportar a alta concorrência dos testes de performance, ativamos o modo **Write-Ahead Logging (WAL)**, ajustamos a sincronia para `NORMAL` e definimos um tempo limite de espera de 5 segundos (`busy_timeout = 5000`) para evitar travamentos de escrita (`database is locked`).
* **k6**: Ferramenta de teste de carga moderna e leve para validar métricas como vazão (RPS), tempos de resposta (p95) e taxas de erro sob estresse.

---

## 🚀 Como Executar a API

### 1. Instalar as dependências
Certifique-se de ter o Node.js instalado (v18 ou superior). No terminal da pasta do projeto, execute:
```bash
npm install
```

### 2. Iniciar a API em Modo de Desenvolvimento (com logs detalhados)
Para validar o funcionamento das rotas visualizando os logs de cada requisição no console:
```bash
npm run dev
```

### 3. Iniciar a API em Modo de Performance 🚀
Durante a execução de testes de carga reais, **é vital desabilitar ou minimizar a saída de logs no console**, pois a gravação síncrona no terminal consome muita CPU e gargala o Node.js. 

Inicie o servidor informando a variável de ambiente `PERF_TEST=true`:

**No PowerShell (Windows):**
```powershell
$env:PERF_TEST="true"; npm start
```

**No CMD (Windows):**
```cmd
set PERF_TEST=true&& npm start
```

**No Linux/macOS:**
```bash
PERF_TEST=true npm start
```

A API estará disponível em `http://127.0.0.1:3000`.

---

## 📦 Detalhes dos Endpoints (CRUD)

Todos os endpoints estão sob o prefixo `/api`:

| Método | Rota | Descrição | Payload (JSON) / Query Params |
| :--- | :--- | :--- | :--- |
| **GET** | `/health` | Checa saúde da API e modo de logs | Nenhum |
| **POST** | `/api/products` | Cria um produto | `{"name": string, "description": string, "price": number, "stock": number}` |
| **GET** | `/api/products` | Lista produtos paginados | Query: `?page=1&limit=10` (máximo limit = 100) |
| **GET** | `/api/products/:id` | Detalha um produto específico | Nenhum |
| **PUT** | `/api/products/:id` | Atualiza dados de um produto | Qualquer campo opcional do schema de criação |
| **DELETE** | `/api/products/:id` | Remove um produto | Nenhum |

---

## 📈 Como Executar os Testes do k6

Os testes simulam um comportamento de usuário real de forma estatística:
* **60%** Navegação na listagem (`GET /products`)
* **20%** Detalhamento de produto (`GET /products/:id`)
* **10%** Criação de novo produto (`POST /products`)
* **8%** Atualização de produto (`PUT /products/:id`)
* **2%** Deleção de produto (`DELETE /products/:id`)

Cada Virtual User (VU) armazena em memória os IDs de produtos que criou para consultá-los ou modificá-los de maneira realista.

### Instalação do k6
Caso não possua o k6 instalado, baixe o instalador no site oficial: [k6.io](https://k6.io/docs/getting-started/installation/).

### Cenários de Testes Disponíveis:

#### A. Teste de Carga Padrão (Load Test)
Simula um fluxo normal de usuários acessando a aplicação de forma gradual.
* **Carga**: Sobe até 50 usuários virtuais concorrentes em 30s, sustenta por 1 minuto e desce.
* **Execução**:
  ```bash
  k6 run k6/load-test.js
  ```

#### B. Teste de Estresse (Stress Test)
Aumenta a concorrência sistematicamente para descobrir o limite de requisições por segundo (throughput) que a API e o SQLite suportam antes de degradar o tempo de resposta ou começar a falhar.
* **Carga**: Sobe até 100 VUs, depois até 200 VUs.
* **Execução**:
  ```bash
  k6 run k6/stress-test.js
  ```

#### C. Teste de Pico (Spike Test)
Testa a capacidade do servidor de resistir e se recuperar de um aumento súbito e brutal de acessos.
* **Carga**: Salta de 0 para 500 VUs concorrentes em apenas 10 segundos, mantendo por 30s.
* **Execução**:
  ```bash
  k6 run k6/spike-test.js
  ```

---

## 📊 Principais Métricas a Analisar no Relatório

Ao final de cada teste, o k6 exibirá um resumo de métricas. Preste atenção em:
* **`http_reqs`**: O número total de requisições enviadas e a média por segundo (RPS/vazão).
* **`http_req_duration`**: Tempo de resposta total da requisição. Foque nas métricas `p(95)` e `p(99)` (95% e 99% das requisições foram mais rápidas do que esse valor).
* **`http_req_failed`**: Taxa de erros. Deve se manter em 0% (ou muito próxima de zero) para indicar alta confiabilidade do sistema.
* **`checks`**: A porcentagem de validações personalizadas que passaram com sucesso (status HTTP corretos e payloads contendo IDs válidos).

---

## 🤖 Integração Contínua (GitHub Actions)

O projeto inclui um fluxo de CI configurado em [.github/workflows/k6-performance.yml](file:///c:/tech/ia/k6-perf-crud/.github/workflows/k6-performance.yml).

Sempre que houver um `push` ou `pull_request` para os ramos `main` ou `master` (ou quando disparado de forma manual), a action irá:
1. Configurar o ambiente Node.js.
2. Iniciar a API em modo performance em segundo plano.
3. Aguardar até que a rota `/health` retorne sucesso.
4. Instalar o `k6` no runner.
5. Executar o roteiro de teste de carga (`load-test.js`) e validar os thresholds de aceitação (taxa de erro < 1% e p(95) < 150ms).

