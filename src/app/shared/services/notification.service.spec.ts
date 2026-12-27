import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { NotificationService } from './notification.service';
import { AuthService } from './auth.service';

describe('NotificationService', () => {
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    vi.useRealTimers();
  });

  it('refreshes unread count immediately on refresh(), visibilitychange, and every 15 seconds', async () => {
    vi.useFakeTimers();
    const userSignal = signal<any>({ id: 1, name: 'Test' });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { user: userSignal } },
      ],
    });

    const service = TestBed.inject(NotificationService);
    const http = TestBed.inject(HttpTestingController);

    TestBed.flushEffects();
    await vi.advanceTimersByTimeAsync(0);
    http.expectOne('/api/notifications/count').flush({ unread: 2 });
    expect(service.unread()).toBe(2);

    service.refresh();
    http.expectOne('/api/notifications/count').flush({ unread: 3 });
    expect(service.unread()).toBe(3);

    document.dispatchEvent(new Event('visibilitychange'));
    http.expectOne('/api/notifications/count').flush({ unread: 4 });
    expect(service.unread()).toBe(4);

    await vi.advanceTimersByTimeAsync(15000);
    http.expectOne('/api/notifications/count').flush({ unread: 5 });
    expect(service.unread()).toBe(5);
  });
});
