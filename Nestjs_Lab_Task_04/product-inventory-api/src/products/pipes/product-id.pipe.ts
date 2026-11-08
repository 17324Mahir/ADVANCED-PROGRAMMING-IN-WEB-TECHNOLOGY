import { BadRequestException, Injectable } from '@nestjs/common';
import type { PipeTransform } from '@nestjs/common';

@Injectable()
export class ProductIdPipe implements PipeTransform<number, number> {
  transform(id: number): number {
    if (id < 1 || id > 2147483647) {
      throw new BadRequestException(
        'Product id must be between 1 and 2147483647',
      );
    }
    return id;
  }
}
