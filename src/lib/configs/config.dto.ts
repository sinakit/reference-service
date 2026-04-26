import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
  Staging = 'staging'
}

export class EnvironmentVariables {
  @IsEnum(Environment)
  @IsNotEmpty()
  NODE_ENV!: Environment;

  @Transform(x => +x.value)
  @IsNumber()
  @IsNotEmpty()
  PORT!: number;

  // CORS
  @IsString()
  @IsOptional()
  CORS_ORIGIN?: string;

}
