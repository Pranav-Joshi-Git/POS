import { TestBed } from '@angular/core/testing';
import { getQuotaDay } from '../utils/ist-date';
import { ReadCounterService } from './read-counter.service';

function createService(): ReadCounterService {
  TestBed.resetTestingModule();
  return TestBed.inject(ReadCounterService);
}

describe('ReadCounterService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts at zero without a warning', () => {
    const service = createService();
    expect(service.readsToday()).toBe(0);
  });

  it('counts the documents of a request plus one for the rules lookup', () => {
    const service = createService();
    service.addRequest(10);
    expect(service.readsToday()).toBe(11);
  });

  it('counts a request that finds nothing as one read plus the lookup', () => {
    const service = createService();
    service.addRequest(0);
    expect(service.readsToday()).toBe(2);
  });

  it('keeps the count after a reload', () => {
    createService().addRequest(4);
    expect(createService().readsToday()).toBe(5);
  });

  it('knows the free daily limit', () => {
    expect(createService().limit).toBe(50000);
  });

  it('forgets the count of an earlier day', () => {
    localStorage.setItem('crunchx-reads', JSON.stringify({ day: '2020-01-01', count: 30000 }));
    expect(createService().readsToday()).toBe(0);
    expect(getQuotaDay(new Date())).not.toBe('2020-01-01');
  });
});
