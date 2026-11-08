import { PartialType } from '@nestjs/mapped-types';
import { CreateProductDto } from './create-product.dto';

export class PartialUpdateProductDto extends PartialType(CreateProductDto, {
  skipNullProperties: false,
}) {}
