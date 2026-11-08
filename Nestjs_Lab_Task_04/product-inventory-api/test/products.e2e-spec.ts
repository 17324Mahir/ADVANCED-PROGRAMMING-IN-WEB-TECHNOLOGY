import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';
import request from 'supertest';
import type { App } from 'supertest/types';
import { Repository } from 'typeorm';
import { databaseOptions } from '../src/database.config';
import { Products } from '../src/products/entities/products.entity';
import { ProductsModule } from '../src/products/products.module';
import { createValidationPipe } from '../src/validation';

interface ProductResponse {
  id: number;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  category: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// These tests use PostgreSQL, not an in-memory substitute. They only remove rows
// created by this suite, and never clear tables or drop a database/schema.
describe('Products API with PostgreSQL (e2e)', () => {
  let app: INestApplication<App>;
  let repository: Repository<Products>;
  let missingId = 2147483647;
  const createdIds: number[] = [];
  const run = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const category = `Lab4 test ${run}`;
  const validBody = () => ({
    name: `Test product ${run}`,
    price: 29.99,
    category,
  });

  async function createProduct(extra: Record<string, unknown> = {}) {
    const response = await request(app.getHttpServer())
      .post('/products')
      .send({ ...validBody(), ...extra })
      .expect(201);
    const product = response.body.data as ProductResponse;
    createdIds.push(product.id);
    return product;
  }

  beforeAll(async () => {
    const testDatabase =
      process.env.DB_TEST_DATABASE ?? 'product_inventory_lab4_test';
    if (!/test/i.test(testDatabase)) {
      throw new Error(
        'DB_TEST_DATABASE must contain "test" to protect lab data.',
      );
    }
    const module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          ...databaseOptions(),
          database: testDatabase,
          autoLoadEntities: true,
          synchronize: true,
        }),
        ProductsModule,
      ],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(createValidationPipe());
    await app.init();
    repository = module.get<Repository<Products>>(getRepositoryToken(Products));
    while (await repository.findOne({ where: { id: missingId } })) {
      missingId -= 1;
    }
  });

  afterAll(async () => {
    try {
      if (repository && createdIds.length > 0) {
        await repository.delete(createdIds);
      }
    } finally {
      if (app) await app.close();
    }
  });

  it('POST persists the product with numeric price, defaults, and database timestamps', async () => {
    const product = await createProduct();
    expect(product).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        ...validBody(),
        description: null,
        stock: 0,
        isActive: true,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      }),
    );
    expect(Number.isNaN(Date.parse(product.createdAt))).toBe(false);
    expect(Number.isNaN(Date.parse(product.updatedAt))).toBe(false);
    const stored = await repository.findOne({ where: { id: product.id } });
    expect(stored).toEqual(
      expect.objectContaining({ name: product.name, price: 29.99, stock: 0 }),
    );
    expect(stored?.createdAt).toBeInstanceOf(Date);
  });

  it('POST transforms numeric strings while keeping boolean values strict', async () => {
    const product = await createProduct({
      price: '15.25',
      stock: '3',
      isActive: false,
      description: 'A validated description',
    });
    expect(product).toEqual(
      expect.objectContaining({
        price: 15.25,
        stock: 3,
        isActive: false,
        description: 'A validated description',
      }),
    );
  });

  it('GET /products returns a count and products ordered by newest creation first', async () => {
    const first = await createProduct({ name: `First ${run}` });
    const second = await createProduct({ name: `Second ${run}` });
    const response = await request(app.getHttpServer())
      .get('/products')
      .expect(200);
    const products = response.body.data as ProductResponse[];
    expect(response.body.count).toBe(products.length);
    expect(products.map((product) => product.id)).toEqual(
      expect.arrayContaining([first.id, second.id]),
    );
    for (let index = 1; index < products.length; index += 1) {
      expect(Date.parse(products[index - 1].createdAt)).toBeGreaterThanOrEqual(
        Date.parse(products[index].createdAt),
      );
    }
  });

  it('GET /products/:id returns the persisted product', async () => {
    const product = await createProduct();
    const response = await request(app.getHttpServer())
      .get(`/products/${product.id}`)
      .expect(200);
    expect(response.body.data).toEqual(product);
  });

  it('GET category returns only products in the requested category', async () => {
    const target = await createProduct({ category: `${category} selected` });
    await createProduct({ category: `${category} other` });
    const response = await request(app.getHttpServer())
      .get(`/products/category/${encodeURIComponent(`${category} selected`)}`)
      .expect(200);
    expect(response.body.count).toBe(1);
    expect(response.body.data).toEqual([target]);
  });

  it('GET search uses case-insensitive substring matching and avoids the generic ID route', async () => {
    const name = `UniquePHONE${run}`;
    const product = await createProduct({ name });
    const response = await request(app.getHttpServer())
      .get('/products/search')
      .query({ keyword: name.toLowerCase().slice(3, -2) })
      .expect(200);
    expect(
      response.body.data.map((item: ProductResponse) => item.id),
    ).toContain(product.id);
    expect(response.body.count).toBe(response.body.data.length);
  });

  it('GET search treats percent and underscore as literal characters', async () => {
    const target = await createProduct({ name: `Literal%_marker${run}` });
    await createProduct({ name: `LiteralXXmarker${run}` });
    const response = await request(app.getHttpServer())
      .get('/products/search')
      .query({ keyword: `%_marker${run}` })
      .expect(200);
    expect(response.body.data.map((item: ProductResponse) => item.id)).toEqual([
      target.id,
    ]);
  });

  it('PATCH changes supplied fields and preserves omitted fields and creation time', async () => {
    const product = await createProduct({
      description: 'Keep this description',
      stock: 12,
      isActive: false,
    });
    const response = await request(app.getHttpServer())
      .patch(`/products/${product.id}`)
      .send({ price: 24.99, stock: 9 })
      .expect(200);
    expect(response.body.data).toEqual(
      expect.objectContaining({
        ...product,
        price: 24.99,
        stock: 9,
        updatedAt: expect.any(String),
      }),
    );
    expect(Date.parse(response.body.data.updatedAt)).toBeGreaterThanOrEqual(
      Date.parse(product.updatedAt),
    );
  });

  it('PATCH accepts an empty partial body without changing product fields', async () => {
    const product = await createProduct();
    const response = await request(app.getHttpServer())
      .patch(`/products/${product.id}`)
      .send({})
      .expect(200);
    expect(response.body.data).toEqual(
      expect.objectContaining({ ...product, updatedAt: expect.any(String) }),
    );
  });

  it('PUT replaces fields and resets omitted optional values to their defaults', async () => {
    const product = await createProduct({
      description: 'Remove this description',
      stock: 42,
      isActive: false,
    });
    const replacement = {
      name: `Replacement ${run}`,
      price: 99.99,
      category: `${category} replacement`,
    };
    const response = await request(app.getHttpServer())
      .put(`/products/${product.id}`)
      .send(replacement)
      .expect(200);
    expect(response.body.data).toEqual(
      expect.objectContaining({
        ...replacement,
        id: product.id,
        description: null,
        stock: 0,
        isActive: true,
        createdAt: product.createdAt,
      }),
    );
    const stored = await repository.findOne({ where: { id: product.id } });
    expect(stored).toEqual(
      expect.objectContaining({ ...replacement, description: null, stock: 0 }),
    );
  });

  it('PATCH toggle flips active status twice and persists each change', async () => {
    const product = await createProduct();
    for (const isActive of [false, true]) {
      const response = await request(app.getHttpServer())
        .patch(`/products/${product.id}/toggle`)
        .expect(200);
      expect(response.body.data.isActive).toBe(isActive);
      const stored = await repository.findOne({ where: { id: product.id } });
      expect(stored?.isActive).toBe(isActive);
    }
  });

  it('DELETE removes the product and repeated deletion or retrieval returns 404', async () => {
    const product = await createProduct();
    const response = await request(app.getHttpServer())
      .delete(`/products/${product.id}`)
      .expect(200);
    expect(response.body.id).toBe(product.id);
    expect(await repository.findOne({ where: { id: product.id } })).toBeNull();
    await request(app.getHttpServer())
      .delete(`/products/${product.id}`)
      .expect(404);
    await request(app.getHttpServer())
      .get(`/products/${product.id}`)
      .expect(404);
  });

  it.each([
    ['missing name', { name: undefined }],
    ['empty name', { name: '' }],
    ['non-string name', { name: 17 }],
    ['missing category', { category: undefined }],
    ['negative price', { price: -5 }],
    ['zero price', { price: 0 }],
    ['non-numeric price', { price: 'not-a-number' }],
    ['excess decimal places', { price: 1.234 }],
    ['out-of-range price', { price: 100000000 }],
    ['negative stock', { stock: -1 }],
    ['boolean price', { price: true }],
    ['blank price', { price: '   ' }],
    ['boolean stock', { stock: true }],
    ['blank stock', { stock: '' }],
    ['fractional stock', { stock: 1.5 }],
    ['string boolean', { isActive: 'false' }],
    ['unknown field', { unexpected: true }],
    ['client timestamp', { createdAt: '2020-01-01T00:00:00Z' }],
  ])('POST rejects %s with a validation response', async (_label, invalid) => {
    const response = await request(app.getHttpServer())
      .post('/products')
      .send({ ...validBody(), ...invalid })
      .expect(400);
    expect(response.body.message).toEqual(expect.any(Array));
  });

  it('POST without a body reports required-field validation errors', async () => {
    const response = await request(app.getHttpServer())
      .post('/products')
      .expect(400);
    expect(response.body.message.join(' ')).toEqual(
      expect.stringContaining('name'),
    );
    expect(response.body.message.join(' ')).toEqual(
      expect.stringContaining('price'),
    );
    expect(response.body.message.join(' ')).toEqual(
      expect.stringContaining('category'),
    );
  });

  it('PATCH rejects empty required values and explicit null for nonnullable fields', async () => {
    const product = await createProduct();
    for (const body of [
      { name: '' },
      { name: null },
      { price: null },
      { stock: null },
      { isActive: null },
      { category: null },
    ]) {
      await request(app.getHttpServer())
        .patch(`/products/${product.id}`)
        .send(body)
        .expect(400);
    }
    const unchanged = await repository.findOne({ where: { id: product.id } });
    expect(unchanged?.name).toBe(product.name);
  });

  it('PUT requires name, price, and category even for an existing product', async () => {
    const product = await createProduct();
    const response = await request(app.getHttpServer())
      .put(`/products/${product.id}`)
      .send({ price: 799.99 })
      .expect(400);
    expect(response.body.message.join(' ')).toEqual(
      expect.stringContaining('name'),
    );
    expect(response.body.message.join(' ')).toEqual(
      expect.stringContaining('category'),
    );
  });

  it('query DTO validation rejects missing/empty keyword and unknown query fields', async () => {
    await request(app.getHttpServer()).get('/products/search').expect(400);
    await request(app.getHttpServer())
      .get('/products/search')
      .query({ keyword: '   ' })
      .expect(400);
    await request(app.getHttpServer())
      .get('/products/search')
      .query({ keyword: 'phone', unknown: 'value' })
      .expect(400);
    await request(app.getHttpServer())
      .get(`/products/category/${encodeURIComponent('   ')}`)
      .expect(400);
  });

  it('ParseIntPipe rejects noninteger IDs for read and mutation routes', async () => {
    await request(app.getHttpServer()).get('/products/not-an-id').expect(400);
    await request(app.getHttpServer())
      .patch('/products/1.5')
      .send({ stock: 3 })
      .expect(400);
    await request(app.getHttpServer())
      .put('/products/abc')
      .send(validBody())
      .expect(400);
    await request(app.getHttpServer()).delete('/products/abc').expect(400);
    await request(app.getHttpServer())
      .patch('/products/abc/toggle')
      .expect(400);
  });

  it('rejects IDs outside the positive PostgreSQL integer range', async () => {
    for (const id of ['0', '-1', '2147483648', '999999999999999999999']) {
      await request(app.getHttpServer()).get(`/products/${id}`).expect(400);
      await request(app.getHttpServer())
        .patch(`/products/${id}`)
        .send({ stock: 1 })
        .expect(400);
      await request(app.getHttpServer())
        .put(`/products/${id}`)
        .send(validBody())
        .expect(400);
      await request(app.getHttpServer()).delete(`/products/${id}`).expect(400);
      await request(app.getHttpServer())
        .patch(`/products/${id}/toggle`)
        .expect(400);
    }
  });

  it('missing products return 404 consistently for read and all mutation methods', async () => {
    await request(app.getHttpServer())
      .get(`/products/${missingId}`)
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/products/${missingId}`)
      .send({ stock: 3 })
      .expect(404);
    await request(app.getHttpServer())
      .put(`/products/${missingId}`)
      .send(validBody())
      .expect(404);
    await request(app.getHttpServer())
      .delete(`/products/${missingId}`)
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/products/${missingId}/toggle`)
      .expect(404);
  });
});
