import { TestBed } from '@angular/core/testing';

import { VotAllocationService } from './vot-allocation.service';

describe('VotAllocationService', () => {
  let service: VotAllocationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(VotAllocationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
