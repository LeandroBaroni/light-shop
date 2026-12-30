import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import Aura from '@primeuix/themes/aura';
import { DEFAULT_GATEWAY_BASE_URL, GatewaySessionService } from '@services/gateway-session.service';
import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { GatewayConfigDialog } from './gateway-config-dialog';

describe('GatewayConfigDialog', () => {
  let httpMock: HttpTestingController;
  let session: GatewaySessionService;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [GatewayConfigDialog],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        providePrimeNG({ theme: { preset: Aura } })
      ]
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
    session = TestBed.inject(GatewaySessionService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('saves token in memory and emits confirmed closeEvent without persisting to storage', () => {
    const fixture = TestBed.createComponent(GatewayConfigDialog);
    const component = fixture.componentInstance;
    const emitted: Array<{ confirmed: boolean; data?: { mode: string; hasToken: boolean } }> = [];
    component.closeEvent.subscribe(ev => emitted.push(ev));

    component.visible.set(true);
    component.onDialogShow();
    component.onTokenInput({ target: { value: 'stg_test_9999' } } as unknown as Event);
    component.onBaseUrlInput({ target: { value: DEFAULT_GATEWAY_BASE_URL } } as unknown as Event);
    component.saveConfig();
    component.handleClose(false); // deve ser ignorado (idempotente)

    expect(session.hasToken()).toBe(true);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(emitted.length).toBe(1);
    expect(emitted[0].confirmed).toBe(true);
    expect(emitted[0].data?.hasToken).toBe(true);
  });

  it('verifies staging health via GET /health and emits success/error toast', async () => {
    const messageService = TestBed.inject(MessageService);
    const toastSpy = vi.spyOn(messageService, 'add');

    const fixture = TestBed.createComponent(GatewayConfigDialog);
    const component = fixture.componentInstance;
    component.onDialogShow();

    const healthPromise = component.verifyStagingHealth();
    const req = httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/health`);
    expect(req.request.method).toBe('GET');
    req.flush({ status: 'ok', environment: 'staging' });
    await healthPromise;

    expect(session.healthStatus()?.available).toBe(true);
    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }));

    const failPromise = component.verifyStagingHealth();
    const failReq = httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/health`);
    failReq.flush({ error: 'sandbox_unavailable' }, { status: 503, statusText: 'Service Unavailable' });
    await failPromise;

    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));
  });
});
