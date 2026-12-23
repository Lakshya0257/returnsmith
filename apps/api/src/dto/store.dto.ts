import { IsInt, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CreateStoreDto {
  @IsNotEmpty()
  @IsString()
  url!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(3)
  prompt!: string;
}

export class PublishVersionDto {
  @IsInt()
  version!: number;
}
