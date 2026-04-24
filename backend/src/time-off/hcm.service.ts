import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class HcmService {
  private readonly logger = new Logger(HcmService.name);
  private readonly HcmUrl = process.env.HCM_URL || 'http://localhost:4000/api/v1';

  constructor(private readonly httpService: HttpService) {}

  async getBalance(employeeId: string, locationId: string): Promise<number | null> {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.HcmUrl}/balances`, {
          params: { employeeId, locationId },
        }),
      );
      return response.data.balance;
    } catch (error) {
      if (error.response?.status === 404) return null;
      this.logger.error(`Failed to get balance from HCM: ${error.message}`);
      throw error;
    }
  }

  async submitTimeOff(employeeId: string, locationId: string, days: number): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.HcmUrl}/time-off`, {
          employeeId,
          locationId,
          days,
        }),
      );
      return { success: true };
    } catch (error) {
      if (error.response?.status === 400) {
        return { success: false, error: error.response.data.error || 'Validation failed at HCM' };
      }
      this.logger.error(`HCM real-time sync failed: ${error.message}`);
      throw error; // Let caller handle network/500 failures to mark as PENDING
    }
  }
}
