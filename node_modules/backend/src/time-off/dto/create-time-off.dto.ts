import { IsString, IsNotEmpty, IsInt, Min } from 'class-validator';

export class CreateTimeOffDto {
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @IsString()
  @IsNotEmpty()
  locationId: string;

  @IsInt()
  @Min(1)
  days: number;
}

export class BatchSyncDto {
  balances: {
    employeeId: string;
    locationId: string;
    balance: number;
  }[];
}
