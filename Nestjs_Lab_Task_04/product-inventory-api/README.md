# Lab Task 04: Product Inventory API

Standalone NestJS project using PostgreSQL and TypeORM for single-entity CRUD, validated DTOs, search, and category filtering. Labs 01–03 are separate projects.

## Local setup with pgAdmin 4

pgAdmin 4 manages the PostgreSQL server; the API connects to that server directly.

1. Open your PostgreSQL server in pgAdmin 4. Use the same **host, port, username, and password** in `.env`.
2. Under **Databases → Create → Database**, create `product_inventory_db`. TypeORM creates the `products` table when the API starts in development.
3. For automated tests, also create `product_inventory_lab4_test`. Tests use this separate database and remove only their own rows.
4. Install Node.js 24 or newer and run these commands from this project directory:

```sh
npm ci
cp .env.example .env
```

Edit `.env` with your connection details, then start the API:

```sh
npm run start:dev
```

**On Mahir's current computer:** the PostgreSQL server is `localhost:5432`, role `mahir`, and the connection succeeds with an empty password. Both lab databases and a working, ignored `.env` have already been created. Keep that `.env`; copying the example over it replaces these working settings. The example uses the common `postgres` role only as a placeholder.

To register this server in pgAdmin 4 if needed, right-click **Servers → Register → Server**. Enter a name such as `Local PostgreSQL`, then in **Connection** use host `localhost`, port `5432`, maintenance database `postgres`, and username `mahir`. Use the password configured for your server; the tested local connection needs none.

After starting the API, refresh **Databases → product_inventory_db → Schemas → public → Tables → products**. Right-click **View/Edit Data → All Rows** to inspect products created through Postman. Refresh the grid after requests.

`.env` is ignored by Git. Environment variables can override its values. `DB_SYNCHRONIZE=true` enables development schema creation; `NODE_ENV=production` always disables synchronization. A production deployment needs a separately managed schema/migrations.

## Test in Postman

1. Import [`postman/Lab_Task_04.postman_collection.json`](postman/Lab_Task_04.postman_collection.json).
2. Keep the collection's `baseUrl` as `http://localhost:3000`, or change it if using another `PORT`.
3. Run the entire collection in order. It covers all 23 scenarios from the assignment: four creates, reads, category/search queries, PATCH/PUT, toggles, deletion, and validation failures.

The collection captures generated IDs, so it works when the database already contains products. It retains three example products for pgAdmin inspection. Running it again adds another set. See [`postman/README.md`](postman/README.md) for details.

You can run the same collection with Postman's Newman CLI:

```sh
npx newman run postman/Lab_Task_04.postman_collection.json
```

## Routes

| Method | Route                            | Purpose                                       |
| ------ | -------------------------------- | --------------------------------------------- |
| POST   | `/products`                      | Create a product                              |
| GET    | `/products`                      | All products, newest first                    |
| GET    | `/products/search?keyword=phone` | Case-insensitive name substring search        |
| GET    | `/products/category/Electronics` | Exact category filter                         |
| GET    | `/products/:id`                  | Fetch a product                               |
| PATCH  | `/products/:id`                  | Change supplied fields                        |
| PUT    | `/products/:id`                  | Replace fields; reset omitted optional fields |
| DELETE | `/products/:id`                  | Delete a product                              |
| PATCH  | `/products/:id/toggle`           | Flip `isActive`                               |

POST returns **201**; other successful routes return **200**. Missing products return **404**, and invalid DTOs/IDs return **400**. Specific search/category routes are declared before `:id` routes.

Example create body:

```json
{
  "name": "iPhone 15",
  "price": 999.99,
  "stock": 50,
  "category": "Electronics"
}
```

Responses use `{ "message": "...", "data": product }`. Lists add `count`; deletion returns `{ "message": "Product deleted", "id": 4 }`.

## Validation and update behavior

- Required: nonempty string `name`, positive numeric `price`, nonempty string `category`.
- Optional: string or null `description`, nonnegative integer `stock`, boolean `isActive`.
- Price supports at most two decimal places and a maximum of `99999999.99` to fit PostgreSQL `decimal(10,2)`. The API returns price as a JSON number.
- Numeric strings are transformed to numbers. Boolean strings are rejected. Unknown JSON fields and client-supplied IDs/timestamps are rejected.
- Names/categories are trimmed. Search requires a nonempty `keyword`; wildcard characters are treated literally.
- **PATCH** uses `PartialType(CreateProductDto)` and preserves omitted fields. Explicit null is rejected for nonnullable fields.
- **PUT** extends `CreateProductDto`, retaining required name/price/category. Omitted optional fields reset to `description: null`, `stock: 0`, and `isActive: true`. This follows the PDF's DTO definition and valid PUT sample, where optional fields may be omitted.
- TypeORM manages `createdAt` and `updatedAt`; application code never assigns them.

## Architecture and verification

`AppModule → ProductsModule → ProductsController → ProductsService → Repository<Products>`

The module registers the entity with `TypeOrmModule.forFeature([Products])`. The service receives it via `@InjectRepository(Products)`. Every database operation uses repository methods; controllers only delegate.

```sh
npm run build
npm run lint
npm test -- --runInBand
# Equivalent test entry point:
npm run test:e2e -- --runInBand
```

Tests use real PostgreSQL, the same validation configuration as `main.ts`, and only `DB_TEST_DATABASE` (default `product_inventory_lab4_test`). They verify persistence, defaults, timestamps, replacement vs partial updates, case-insensitive/literal search, validation, and 404 responses. They never clear a table or drop a schema/database.

For the compiled application:

```sh
npm run build
npm run start:prod
```

`start:prod` runs the compiled build; set `NODE_ENV=production` separately when deploying. Keep `DB_SYNCHRONIZE` enabled for this local development lab only.
