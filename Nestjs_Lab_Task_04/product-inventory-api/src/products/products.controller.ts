import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CategoryParamsDto } from './dto/category-params.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { PartialUpdateProductDto } from './dto/partial-update-product.dto';
import { SearchProductsDto } from './dto/search-products.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductIdPipe } from './pipes/product-id.pipe';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  @Get()
  findAll() {
    return this.productsService.findAll();
  }

  @Get('search')
  search(@Query() query: SearchProductsDto) {
    return this.productsService.search(query.keyword);
  }

  @Get('category/:cat')
  findByCategory(@Param() params: CategoryParamsDto) {
    return this.productsService.findByCategory(params.cat);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe, ProductIdPipe) id: number) {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe, ProductIdPipe) id: number,
    @Body() dto: PartialUpdateProductDto,
  ) {
    return this.productsService.update(id, dto);
  }

  @Put(':id')
  replace(
    @Param('id', ParseIntPipe, ProductIdPipe) id: number,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productsService.replace(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe, ProductIdPipe) id: number) {
    return this.productsService.remove(id);
  }

  @Patch(':id/toggle')
  toggleActive(@Param('id', ParseIntPipe, ProductIdPipe) id: number) {
    return this.productsService.toggleActive(id);
  }
}
