import { TestBed } from '@angular/core/testing';

import { MasterFundService } from './master-fund.service';

describe('MasterFundService', () => {
  let service: MasterFundService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MasterFundService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
