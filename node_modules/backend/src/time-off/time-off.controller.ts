import { Controller, Get, Post, Body, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { TimeOffService } from './time-off.service';
import { CreateTimeOffDto, BatchSyncDto } from './dto/create-time-off.dto';

@Controller('time-off')
export class TimeOffController {
  constructor(private readonly timeOffService: TimeOffService) {}

  @Get('dashboard')
  getDashboard(
    @Query('employeeId') employeeId: string,
    @Query('locationId') locationId: string,
  ) {
    return this.timeOffService.getDashboard(employeeId, locationId);
  }

  @Post('request')
  @HttpCode(HttpStatus.CREATED)
  requestTimeOff(@Body() dto: CreateTimeOffDto) {
    return this.timeOffService.requestTimeOff(dto);
  }

  // Webhook for initial/periodic massive batch load from HCM
  @Post('sync/batch')
  @HttpCode(HttpStatus.OK)
  handleBatchSync(@Body() dto: BatchSyncDto) {
    if (!dto.balances || !Array.isArray(dto.balances)) {
      return { error: 'Invalid payload format' };
    }
    return this.timeOffService.handleBatchSync(dto.balances);
  }

  // Admin endpoint to trigger processing PENDING requests locally
  @Post('admin/retry-pending')
  retryPending() {
    return this.timeOffService.processPendingRequests();
  }
}
