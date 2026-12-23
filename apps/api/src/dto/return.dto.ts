import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsIn, IsInt, IsNotEmpty, IsString, IsUUID, Min, ValidateNested } from 'class-validator';
import { CARRIER_EVENTS, REASONS, RESOLUTIONS, type CarrierEvent, type Reason, type Resolution } from '@shared/types';

export class ReturnLineDto {
  @IsNotEmpty()
  @IsString()
  lineId!: string;

  @IsInt()
  @Min(1)
  quantity!: number;

  @IsIn(RESOLUTIONS)
  resolution!: Resolution;

  @IsIn(REASONS)
  reason!: Reason;
}

export class CreateReturnDto {
  @IsUUID()
  orderId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReturnLineDto)
  lines!: ReturnLineDto[];
}

export class CarrierEventDto {
  @IsIn(CARRIER_EVENTS)
  event!: CarrierEvent;
}
