# Copilot Instructions

## Project: Reference Integration Service (NestJS)

### Method Ordering in Classes

- **Public methods first, private methods last** in all service and controller classes.
- Separate private methods with a `// ── Private ──` comment block.

**Correct pattern:**

```ts
@Injectable()
export class FooService {
  constructor(...) {}

  // public methods first
  findAll() { ... }
  findOne(id: number) { ... }

  // ── Private ───────────────────────────────────────────────────────────────

  private helper() { ... }
}
```

**Wrong pattern (do not do this):**

```ts
@Injectable()
export class FooService {
  private helper() { ... } // ❌ private before public

  findAll() { ... }
}
```

---

### API Module Structure

- **Never create a separate NestJS module file (e.g. `*.module.ts`) inside `src/api/`** for any feature (auth, stores, users, etc.).
- All controllers and services under `src/api/` must be registered **directly** in `src/api/api.module.ts`.
- Import each controller into the `controllers` array and each service into the `providers` array of `ApiModule`.

**Correct pattern:**

```ts
// src/api/api.module.ts
@Module({
  imports: [TerminusModule],
  controllers: [HealthController, StoresController, AuthController],
  providers: [StoresService, AuthService]
})
export class ApiModule {}
```

**Wrong pattern (do not do this):**

```ts
// ❌ Do not create src/api/auth/auth.module.ts
// ❌ Do not import feature modules into ApiModule
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [TerminusModule, AuthModule] // ❌
})
export class ApiModule {}
```

---

### Swagger / OpenAPI Best Practices (Kubb-compatible)

Follow [Kubb OAS best practices](https://www.kubb.dev/kubb/guide/oas#best-practices) for all route decorators:

1. **`operationId`**: Every `@ApiOperation` must have a unique, descriptive `operationId` in camelCase verb+Resource format.
   - `listStores`, `getStoreById`, `createStore`, `updateStore`, `deleteStore`
   - `listUsers`, `getUserById`, `createUser`, `updateUser`, `deleteUser`
   - `login`, `refreshToken`, `healthCheck`

2. **Tags**: Always lowercase, matching the resource name (e.g. `'stores'`, `'auth'`, `'health'`).

3. **Summary**: Always include a human-readable `summary`.

**Correct pattern:**

```ts
@ApiTags('stores')
@Controller('stores')
export class StoresController {
  @Get()
  @ApiOperation({ operationId: 'listStores', summary: 'Get all stores (paginated)' })
  findAll() { ... }

  @Get(':id')
  @ApiOperation({ operationId: 'getStoreById', summary: 'Get store by ID' })
  findOne() { ... }

  @Post()
  @ApiOperation({ operationId: 'createStore', summary: 'Create a new store' })
  create() { ... }

  @Patch(':id')
  @ApiOperation({ operationId: 'updateStore', summary: 'Update a store' })
  update() { ... }

  @Delete(':id')
  @ApiOperation({ operationId: 'deleteStore', summary: 'Soft delete a store' })
  remove() { ... }
}
```

**Wrong pattern (do not do this):**

```ts
@ApiTags('Stores') // ❌ uppercase tag
@Controller('stores')
export class StoresController {
  @Get()
  @ApiOperation({ summary: 'Get all stores' }) // ❌ missing operationId
  findAll() { ... }
}
```

---

### Import Conventions

- **Always import types/enums via the `T` namespace from `@common`**, not directly from `@common/types/enum`.
- **Always import utilities via the `UTIL` namespace from `@common`**, not directly from `@common/utils`.
- Other named exports (e.g. `AppExceptionFilter`, `Translate`) can be imported directly from `@common`.

**Correct pattern:**

```ts
import { T, UTIL, AppExceptionFilter } from '@common';

// usage
const langs = [...T.LanguageEnum];
const hash = UTIL.bcrypt(password);
```

**Wrong pattern (do not do this):**

```ts
import { LanguageEnum } from '@common/types/enum'; // ❌
import { bcrypt } from '@common/utils/bcrypt.util'; // ❌
```

---

### Language Detection in Controllers

- **Always use `@I18Next() i18n: I18next`** to detect the current language in controllers. Never use `@Headers('x-language')` directly.
- The i18n middleware (configured in `src/lib/i18next/`) reads the `x-language` request header and exposes it via `i18n.language`.
- Cast to `T.Language` when passing to services.

**Correct pattern:**

```ts
import { I18Next } from '@lib/i18next';
import { I18next } from 'i18next-http-middleware';

@Get()
async findAll(@Query() query: PaginationDto, @I18Next() i18n: I18next) {
  const { data, total } = await this.service.findAll(query.page, query.limit, query.getOffset, i18n.language as T.Language);
  return paginate(data, total, query.page, query.limit);
}

@Get(':id')
async findOne(@Param('id', ParseIntPipe) id: number, @I18Next() i18n: I18next) {
  const data = await this.service.findOne(id, i18n.language as T.Language);
  return successResponse(data);
}
```

**Wrong pattern (do not do this):**

```ts
@Get(':id')
async findOne(@Param('id', ParseIntPipe) id: number, @Headers('x-language') lang: T.Language = 'en') { // ❌
  ...
}
```

---

### i18n Translation Workflow

When adding a new translatable message (e.g. in a thrown exception), follow these steps:

1. **Add the key (PascalCase) to the English locale file** `assets/locales/en/translation.json`:

   ```json
   {
     "InvalidCredentials": "Invalid credentials"
   }
   ```

2. **Add the same key with translated value to all other locale files** (e.g. `assets/locales/kh/translation.json`):

   ```json
   {
     "InvalidCredentials": "ព័ត៌មានសម្ងាត់មិនត្រឹមត្រូវ"
   }
   ```

3. **Run the converter** to regenerate `Translate` enum and `i18next.typing.ts`:

   ```bash
   npm run i18next
   ```

4. **Use `Translate` in code** — import from `@common` and reference the enum key:

   ```ts
   import { Translate } from '@common';

   throw new UnauthorizedException(Translate.InvalidCredentials);
   ```

> The `AppExceptionFilter` will automatically call `i18n.t(Translate[key])` to return the translated message based on the `x-language` request header.

---

### Response Shaping Convention

- **Services must return raw data** (entities, arrays, or `void`). Never call `successResponse()` or `paginate()` inside a service.
- **Controllers are responsible** for wrapping responses using `successResponse()` or `paginate()` from `@common`.

**Correct pattern:**

```ts
// service — returns raw entity
async create(dto: CreateCurrencyDto): Promise<CurrencyEntity> {
  // ...
  return this.currencyRepo.save(currency);
}

// controller — wraps response
async create(@Body() dto: CreateCurrencyDto) {
  const data = await this.currenciesService.create(dto);
  return successResponse(data);
}
```

**Wrong pattern (do not do this):**

```ts
// ❌ service should not wrap response
async create(dto: CreateCurrencyDto) {
  const saved = await this.currencyRepo.save(currency);
  return successResponse(saved); // ❌
}
```

- **DELETE endpoints** should return `successResponse(null)` directly — do **not** add `@HttpCode` or `@ApiResponse` decorators.

**Correct pattern:**

```ts
@Delete(':code')
@ApiOperation({ operationId: 'deleteCurrency', summary: 'Delete a currency' })
async remove(@Param('code') code: string) {
  await this.service.remove(code);
  return successResponse(null);
}
```

**Wrong pattern (do not do this):**

```ts
@Delete(':code')
@ApiOperation({ ... })
@HttpCode(HttpStatus.OK)        // ❌
@ApiResponse({ status: 200 })  // ❌
async remove(@Param('code') code: string) { ... }
```
