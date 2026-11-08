import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { CreateProductDto } from './dto/create-product.dto';
import { PartialUpdateProductDto } from './dto/partial-update-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Products } from './entities/products.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Products)
    private readonly productsRepo: Repository<Products>,
  ) {}

  async create(dto: CreateProductDto) {
    const product = await this.productsRepo.save(this.productsRepo.create(dto));
    return { message: 'Product created', data: product };
  }

  async findAll() {
    const products = await this.productsRepo.find({
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return {
      message: 'All products fetched',
      count: products.length,
      data: products,
    };
  }

  async findOne(id: number) {
    return { message: 'Product fetched', data: await this.getProduct(id) };
  }

  async update(id: number, dto: PartialUpdateProductDto) {
    const product = await this.getProduct(id);
    this.productsRepo.merge(product, dto);
    return {
      message: 'Product updated',
      data: await this.productsRepo.save(product),
    };
  }

  async replace(id: number, dto: UpdateProductDto) {
    const product = await this.getProduct(id);
    // PUT resets omitted optional fields rather than retaining old values.
    this.productsRepo.merge(product, {
      name: dto.name,
      price: dto.price,
      category: dto.category,
      description: dto.description ?? null,
      stock: dto.stock ?? 0,
      isActive: dto.isActive ?? true,
    });
    return {
      message: 'Product replaced',
      data: await this.productsRepo.save(product),
    };
  }

  async remove(id: number) {
    const result = await this.productsRepo.delete(id);
    if (!result.affected)
      throw new NotFoundException(`Product with id ${id} not found`);
    return { message: 'Product deleted', id };
  }

  async findByCategory(category: string) {
    const products = await this.productsRepo.find({
      where: { category },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return {
      message: 'Products fetched by category',
      count: products.length,
      data: products,
    };
  }

  async search(keyword: string) {
    // Treat user input as a substring, including literal SQL LIKE wildcard characters.
    const escaped = keyword.replace(/[\\%_]/g, '\\$&');
    const products = await this.productsRepo.find({
      where: { name: ILike(`%${escaped}%`) },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return {
      message: 'Products fetched by name',
      count: products.length,
      data: products,
    };
  }

  async toggleActive(id: number) {
    const product = await this.getProduct(id);
    product.isActive = !product.isActive;
    return {
      message: 'Product active status toggled',
      data: await this.productsRepo.save(product),
    };
  }

  private async getProduct(id: number) {
    const product = await this.productsRepo.findOne({ where: { id } });
    if (!product)
      throw new NotFoundException(`Product with id ${id} not found`);
    return product;
  }
}
