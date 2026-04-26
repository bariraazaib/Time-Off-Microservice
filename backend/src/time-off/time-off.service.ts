import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Balance } from './entities/balance.entity';
import { TimeOffRequest, TimeOffStatus } from './entities/time-off-request.entity';
import { HcmService } from './hcm.service';
import { CreateTimeOffDto } from './dto/create-time-off.dto';

@Injectable()
export class TimeOffService {
  private readonly logger = new Logger(TimeOffService.name);

  constructor(
    @InjectRepository(Balance)
    private readonly balanceRepo: Repository<Balance>,
    @InjectRepository(TimeOffRequest)
    private readonly requestRepo: Repository<TimeOffRequest>,
    private readonly hcmService: HcmService,
  ) {}

  async getDashboard(employeeId: string, locationId: string) {
    let balance = await this.balanceRepo.findOne({ where: { employeeId, locationId } });
    if (!balance) {
      // Try fetching from HCM real-time if not in local cache
      const hcmVal = await this.hcmService.getBalance(employeeId, locationId);
      if (hcmVal !== null) {
        balance = this.balanceRepo.create({ employeeId, locationId, balance: hcmVal });
        await this.balanceRepo.save(balance);
      } else {
        throw new BadRequestException('Employee location not found in HCM');
      }
    }

    const requests = await this.requestRepo.find({
      where: { employeeId, locationId },
      order: { createdAt: 'DESC' },
    });

    return { balance: balance.balance, requests };
  }

  async requestTimeOff(dto: CreateTimeOffDto): Promise<TimeOffRequest> {
    const { employeeId, locationId, days } = dto;

    // 1. Initial Local Check
    let balanceRecord = await this.balanceRepo.findOne({ where: { employeeId, locationId } });
    if (balanceRecord && balanceRecord.balance < days) {
      throw new BadRequestException('Insufficient balance locally');
    }

    // 2. Persist request as PENDING
    let timeOffReq = this.requestRepo.create({
      employeeId,
      locationId,
      days,
      status: TimeOffStatus.PENDING,
    });
    timeOffReq = await this.requestRepo.save(timeOffReq);

    // 3. Sync to HCM
    try {
      const result = await this.hcmService.submitTimeOff(employeeId, locationId, days);
      if (result.success) {
        timeOffReq.status = TimeOffStatus.APPROVED;
        if (balanceRecord) {
          balanceRecord.balance -= days; // Local deduction
          await this.balanceRepo.save(balanceRecord);
        }
      } else {
        timeOffReq.status = TimeOffStatus.REJECTED;
        timeOffReq.rejectionReason = result.error ?? 'Rejected by HCM';
      }
      return await this.requestRepo.save(timeOffReq);
    } catch (err) {
      // HCM might be down or network error, remains PENDING
      this.logger.warn(`HCM unreachable, request ${timeOffReq.id} remains PENDING for eventual sync.`);
      // (A background cron would pick up PENDING requests and retry)
      return timeOffReq;
    }
  }

  // Batch Sync endpoint called by HCM
  async handleBatchSync(balances: { employeeId: string; locationId: string; balance: number }[]) {
    this.logger.log(`Received batch sync of ${balances.length} records`);
    for (const b of balances) {
      let record = await this.balanceRepo.findOne({
        where: { employeeId: b.employeeId, locationId: b.locationId },
      });
      if (record) {
        record.balance = b.balance;
        await this.balanceRepo.save(record);
      } else {
        await this.balanceRepo.save(this.balanceRepo.create(b));
      }
    }
    return { success: true, processed: balances.length };
  }
  
  // Background Job logic (simulating what a cron would call)
  async processPendingRequests() {
    const pending = await this.requestRepo.find({ where: { status: TimeOffStatus.PENDING } });
    for (const req of pending) {
      try {
        const result = await this.hcmService.submitTimeOff(req.employeeId, req.locationId, req.days);
        if (result.success) {
          req.status = TimeOffStatus.APPROVED;
          const map = await this.balanceRepo.findOne({ where: { employeeId: req.employeeId, locationId: req.locationId } });
          if (map) {
             map.balance -= req.days;
             await this.balanceRepo.save(map);
          }
        } else {
          req.status = TimeOffStatus.REJECTED;
          req.rejectionReason = result.error ?? 'Rejected by HCM';
        }
        await this.requestRepo.save(req);
      } catch (err) {
        // Still down
      }
    }
    return pending.length;
  }
}
