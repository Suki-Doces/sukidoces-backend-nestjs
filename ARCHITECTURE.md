# 🏛️ Arquitetura da API

A API segue a **Clean Architecture**: as regras de negócio ficam no centro e **não conhecem** NestJS, TypeORM, HTTP, bcrypt, JWT nem qualquer outro detalhe técnico. Os detalhes dependem das regras, nunca o contrário.

```mermaid
flowchart TD
    P["🌐 <b>presentation</b><br/>controllers, DTOs, presenters, guards, filter"]
    A["⚙️ <b>application</b><br/>casos de uso + portas"]
    D["💎 <b>domain</b><br/>entidades, regras, contratos de repositório, eventos"]
    I["🔌 <b>infrastructure</b><br/>TypeORM, bcrypt, JWT, Cloudinary, SMTP, Gemini..."]

    P -->|depende de| A
    A -->|depende de| D
    I -.->|implementa as portas| A
    I -->|depende de| D
```

## 📑 Índice

- [A regra de dependência](#-a-regra-de-dependência)
- [Domínio](#-domínio)
- [Aplicação](#-aplicação)
- [Infraestrutura](#-infraestrutura)
- [Apresentação](#-apresentação)
- [Fluxo de uma requisição](#-fluxo-de-uma-requisição)
- [Health check](#-health-check)
- [O que ficou de fora de propósito](#-o-que-ficou-de-fora-de-propósito)

---

## 🧭 A regra de dependência

> [!IMPORTANT]
> Uma camada só pode importar o que está na coluna **Pode importar**. Nenhuma pode importar o que está em **Nunca pode importar**.

| Camada | ✅ Pode importar | ⛔ Nunca pode importar |
|---|---|---|
| `domain` | apenas ela mesma (nenhum pacote) | todo o resto |
| `application` | `domain`, ela mesma e `@nestjs/common` (somente para `@Injectable`) | infrastructure, presentation e qualquer outro pacote |
| `infrastructure` | `domain` e `application` | presentation |
| `presentation` | `domain` e `application` | infrastructure |

**Como isso é garantido:** o comando `npm run check:architecture` varre todos os imports e falha se alguma dessas regras for quebrada. Ele roda na CI.

O `app.module.ts` é a **raiz de composição** e o único lugar autorizado a enxergar todas as camadas.

> [!NOTE]
> **Um compromisso honesto:** os casos de uso carregam o `@Injectable()` do NestJS para que o framework consiga instanciá-los. Esse é o único símbolo do framework dentro de `application`, e ele não prende a lógica a nenhum detalhe de implementação. Uma variante mais estrita registraria os casos de uso por *factories* na raiz de composição.

---

## 💎 Domínio

Classes TypeScript puras, sem decorators.

- **Entidades com comportamento:**
  - `Order`: `place`, `cancel` (com a janela de 2 horas), `markAsPaid`, `ensureBelongsTo`
  - `Product`: `hasEnoughStock`, `decreaseStock`, `subtotalFor`
  - `Coupon`: `isApplicable`, `discountFor`
  - `User` / `Admin`: `toProfile`, de modo que o hash da senha nunca vaza, nem mesmo via `JSON.stringify`
  - `ContactMessage.respond`, `Webhook.subscribesTo` e `CartItem.belongsTo`
- **Erros de domínio** (`InsufficientStockError`, `CancellationWindowExpiredError`, ...). O domínio nunca lança erros HTTP.
- **Eventos de domínio** (`OrderCreatedEvent`, ...).
- **Contratos de repositório:** classes abstratas (`UserRepository`, `OrderRepository`, ...). Uma classe abstrata serve ao mesmo tempo de interface e de token de injeção, então não é preciso `@Inject(SYMBOL)`.
- **Modelo de saúde:** `buildHealthReport` define o que significa "saudável" (todas as sondas ativas).

---

## ⚙️ Aplicação

Uma classe por ação de negócio, cada uma com um único método `execute()`, agrupadas por área:

`auth` · `users` · `products` · `categories` · `cart` · `orders` · `customers` · `admin` · `notifications` · `contacts` · `chat` · `webhooks` · `feature-flags` · `health`

Os casos de uso recebem entradas simples e devolvem dados simples ou entidades de domínio. Eles não sabem nada de HTTP: lançam `ApplicationError`s (`NotFoundError`, `BadRequestError`, ...) ou os erros do domínio.

### 🔌 Portas

As portas (`application/ports`) descrevem tudo o que fica fora da lógica de negócio:

| Porta | Adaptador (infrastructure) |
|---|---|
| `PasswordHasher` | `BcryptPasswordHasher` |
| `TokenService` | `JwtTokenService` (segredos separados para access e refresh token) |
| `ImageStorage` | `CloudinaryImageStorage` |
| `EmailSender` | `SmtpEmailSender` (apenas registra em log quando o SMTP não está configurado) |
| `ChatAssistant` | `GeminiChatAssistant` |
| `EventPublisher` | `EventEmitterPublisher` |
| `CacheStore` | `CacheManagerStore` (em memória; usar Redis é só uma mudança de configuração) |
| `WebhookClient` | `FetchWebhookClient` |
| `ErrorReporter` | `SentryErrorReporter` (inativo sem `SENTRY_DSN`) |
| `AppLogger` | `NestAppLogger` |
| `Metrics` | `PrometheusMetrics` |
| `UnitOfWork` | `TypeOrmUnitOfWork` |
| `HealthProbe[]` | `DatabaseHealthProbe`, `MemoryHealthProbe` |

Todas as ligações ficam em `infrastructure/infrastructure.module.ts` (e em `persistence.module.ts`, para os repositórios).

---

## 🔧 Infraestrutura

- **Persistência.** As classes de domínio são mapeadas para o banco com `EntitySchema` do TypeORM (`persistence/schemas/schemas.ts`). Assim o domínio não precisa de decorators de ORM, nem de um segundo conjunto de "entidades do ORM" ou de *mappers*. Esse arquivo é o único que conhece os nomes de tabelas e colunas. Os repositórios do TypeORM implementam os contratos do domínio.
- **Transações.** `UnitOfWork.run(work)` entrega ao caso de uso repositórios ligados à transação. O checkout (pedido + itens + estoque) e o cancelamento (status + estoque) são atômicos. As alterações de estoque são comandos `quantity = quantity ± N`, nunca "ler, calcular e gravar de volta", então checkouts simultâneos não sobrescrevem um ao outro.
- **Eventos.** Os *handlers* traduzem eventos de domínio em notificações para o admin (`AdminNotificationHandler`) e em envios de webhook (`WebhookDispatchHandler`). Adicionar uma nova reação não exige mexer no caso de uso que levantou o evento.

---

## 🌐 Apresentação

- **Controllers** finos: leem a requisição, chamam um caso de uso e embrulham o resultado em `{ success, message, data }`.
- **DTOs** validam a entrada com `class-validator`.
- **Presenters** (`support/presenters.ts`) montam o formato das respostas.
- **Um único filtro de exceções** é o único lugar onde erros de aplicação e de domínio viram status HTTP. Erros 4xx são registrados como *warning*; erros 5xx são registrados com a stack trace e enviados ao `ErrorReporter`.
- **Guards:** `JwtAuthGuard`, `OptionalAuthGuard`, `AdminGuard` e `FeatureFlagGuard('key')`. Eles usam a porta `TokenService`, não uma biblioteca de JWT.

### 📜 O contrato HTTP público fica em uma única camada

Rotas (`/usuario/registro`), nomes de campos da requisição (`nome`, `senha`) e nomes de campos da resposta (`id_pedido`, `valor_total`) formam o contrato com os clientes web e mobile existentes, por isso **não foram renomeados**. Eles ficam confinados à `presentation`:

| O quê | Onde fica |
|---|---|
| Rotas | nos controllers |
| Nomes dos campos da requisição | no `@Expose({ name })` dos DTOs |
| Nomes dos campos da resposta | nos presenters |

Tudo o que está atrás dessa camada usa nomes em inglês. Se um dia o contrato for renomeado, só esses três lugares mudam.

O mesmo vale para os valores persistidos: os membros dos enums são em inglês (`OrderStatus.PAID`), mas seus valores são os que o banco já armazena (`'pago'`).

---

## 🔄 Fluxo de uma requisição

```mermaid
flowchart LR
    H([HTTP]) --> M[middleware] --> G[guards] --> V["ValidationPipe<br/>(DTO)"] --> C[controller] --> U["caso de uso"]
    U --> E["regras da<br/>entidade de domínio"] --> R["contrato do<br/>repositório"] --> T[TypeORM] --> DB[(MySQL)]
    U -.->|resultado| PR[presenter] -.-> C
    U -.->|erros| F["AllExceptionsFilter"] -.-> S([status HTTP])
```

---

## 🩺 Health check

O `CheckHealthUseCase` executa todas as `HealthProbe` registradas em paralelo; uma sonda que lança erro conta como indisponível. O `buildHealthReport` (domínio) agrega o resultado, e o `HealthController` o converte em `200` ou `503`.

> [!TIP]
> O `GET /health/live` **não verifica nenhuma dependência** de propósito. Assim, um orquestrador não reinicia um processo saudável só porque o banco de dados está fora do ar.

---

## 🚫 O que ficou de fora de propósito

| Item | Motivo |
|---|---|
| **Proteção CSRF** | Não se aplica a uma API sem estado que usa bearer token. |
| **Cache Redis, APM e gerenciador de segredos** | Dependem de serviços externos; as portas já estão prontas. |
| **Revogação do access token no logout** | O access token continua válido até expirar (15 minutos). O logout revoga o refresh token enviado, impedindo que ele emita um novo access token. |