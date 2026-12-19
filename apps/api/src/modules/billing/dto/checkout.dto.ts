import { IsIn, IsUUID } from 'class-validator';

export class CheckoutDto {
  @IsUUID()
  planId!: string;

  @IsIn(['monthly', 'yearly'])
  interval!: 'monthly' | 'yearly';
}
