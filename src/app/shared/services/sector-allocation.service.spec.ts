import { TestBed } from '@angular/core/testing';

import { SectorAllocationService } from './sector-allocation.service';

describe('SectorAllocationService', () => {
  let service: SectorAllocationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SectorAllocationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
