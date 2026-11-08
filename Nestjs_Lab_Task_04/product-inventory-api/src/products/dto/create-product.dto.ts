import { Transform, Type } from 'class-transformer';
import type { TransformFnParams } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

// Keep numeric-string support without coercing booleans or blank strings to numbers.
function numericInput({ value, obj, key }: TransformFnParams): unknown {
  const raw: unknown = (obj as Record<string, unknown>)[key];
  return typeof raw === 'number' ||
    (typeof raw === 'string' && raw.trim() !== '')
    ? value
    : raw;
}

export class CreateProductDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @Type(() => Number)
  @Transform(numericInput)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(99999999.99)
  price: number;

  // Undefined uses the database default; null is not a valid stock value.
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Type(() => Number)
  @Transform(numericInput)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  stock?: number;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  category: string;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
