import { Test, TestingModule } from '@nestjs/testing';
import { TimeOffService } from './time-off.service';
import { HcmService } from './hcm.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Balance } from './entities/balance.entity';
import { TimeOffRequest, TimeOffStatus } from './entities/time-off-request.entity';
import { BadRequestException } from '@nestjs/common';

describe('TimeOffService', () => {
  let service: TimeOffService;
  let hcmService: HcmService;

  const mockBalanceRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockRequestRepo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
  };

  const mockHcmService = {
    getBalance: jest.fn(),
    submitTimeOff: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TimeOffService,
        { provide: getRepositoryToken(Balance), useValue: mockBalanceRepo },
        { provide: getRepositoryToken(TimeOffRequest), useValue: mockRequestRepo },
        { provide: HcmService, useValue: mockHcmService },
      ],
    }).compile();

    service = module.get<TimeOffService>(TimeOffService);
    hcmService = module.get<HcmService>(HcmService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('requestTimeOff', () => {
    it('should reject if local balance is insufficient', async () => {
      mockBalanceRepo.findOne.mockResolvedValue({ employeeId: '1', balance: 2 });
      
      await expect(service.requestTimeOff({ employeeId: '1', locationId: 'L1', days: 5 }))
        .rejects
        .toThrow(BadRequestException);
    });

    it('should approve if HCM succeeds', async () => {
      mockBalanceRepo.findOne.mockResolvedValue({ employeeId: '1', locationId: 'L1', balance: 10 });
      mockRequestRepo.create.mockReturnValue({ employeeId: '1', days: 2, status: TimeOffStatus.PENDING });
      mockRequestRepo.save.mockImplementation(async (req) => req); // return what is saved
      mockHcmService.submitTimeOff.mockResolvedValue({ success: true });

      const result = await service.requestTimeOff({ employeeId: '1', locationId: 'L1', days: 2 });

      expect(mockHcmService.submitTimeOff).toHaveBeenCalledWith('1', 'L1', 2);
      expect(result.status).toBe(TimeOffStatus.APPROVED);
      expect(mockBalanceRepo.save).toHaveBeenCalledWith({ employeeId: '1', locationId: 'L1', balance: 8 });
    });

    it('should leave as PENDING if HCM throws (network error)', async () => {
      mockBalanceRepo.findOne.mockResolvedValue({ employeeId: '1', locationId: 'L1', balance: 10 });
      const pendingReq = { employeeId: '1', days: 2, status: TimeOffStatus.PENDING };
      mockRequestRepo.create.mockReturnValue(pendingReq);
      mockRequestRepo.save.mockImplementation(async (req) => req);
      mockHcmService.submitTimeOff.mockRejectedValue(new Error('Network Down'));

      const result = await service.requestTimeOff({ employeeId: '1', locationId: 'L1', days: 2 });

      expect(result.status).toBe(TimeOffStatus.PENDING);
    });

    it('should REJECT if HCM returns explicit validation error', async () => {
      mockBalanceRepo.findOne.mockResolvedValue({ employeeId: '1', locationId: 'L1', balance: 10 });
      const pendingReq = { employeeId: '1', days: 2, status: TimeOffStatus.PENDING };
      mockRequestRepo.create.mockReturnValue(pendingReq);
      mockRequestRepo.save.mockImplementation(async (req) => req);
      mockHcmService.submitTimeOff.mockResolvedValue({ success: false, error: 'Insufficient funds' });

      const result = await service.requestTimeOff({ employeeId: '1', locationId: 'L1', days: 2 });

      expect(result.status).toBe(TimeOffStatus.REJECTED);
      expect(result.rejectionReason).toBe('Insufficient funds');
    });
  });
});
