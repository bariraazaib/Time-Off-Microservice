import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TimeOffController } from './time-off.controller';
import { TimeOffService } from './time-off.service';
import { HcmService } from './hcm.service';
import { Balance } from './entities/balance.entity';
import { TimeOffRequest } from './entities/time-off-request.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Balance, TimeOffRequest]),
    HttpModule,
  ],
  controllers: [TimeOffController],
  providers: [TimeOffService, HcmService],
})
export class TimeOffModule {}
