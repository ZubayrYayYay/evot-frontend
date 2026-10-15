import { TestBed } from '@angular/core/testing';

import { FundApplicationService } from './fund-application.service';

describe('FundApplicationService', () => {
  let service: FundApplicationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FundApplicationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
