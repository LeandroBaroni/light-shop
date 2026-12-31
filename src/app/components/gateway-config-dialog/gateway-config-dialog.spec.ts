import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { GatewayFacade } from '@facades/gateway.facade';
import Aura from '@primeuix/themes/aura';
import { DEFAULT_GATEWAY_BASE_URL } from '@services/gateway-session.service';
import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { GatewayConfigDialog } from './gateway-config-dialog';

describe('GatewayConfigDialog', () => {
  let httpMock: HttpTestingController;
  let gatewayFacade: GatewayFacade;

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
    gatewayFacade = TestBed.inject(GatewayFacade);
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
    component.handleClose(false);

    expect(gatewayFacade.hasToken()).toBe(true);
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
    component.visible.set(true);
    component.onDialogShow();
    fixture.detectChanges();
    await fixture.whenStable();

    const healthPromise = component.verifyStagingHealth();
    fixture.detectChanges();
    const req = httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/health`);
    expect(req.request.method).toBe('GET');
    req.flush({ status: 'ok', environment: 'staging' });
    await healthPromise;
    fixture.detectChanges();

    expect(gatewayFacade.healthStatus()?.available).toBe(true);
    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }));

    const failPromise = component.verifyStagingHealth();
    const failReq = httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/health`);
    failReq.flush({ error: 'sandbox_unavailable' }, { status: 503, statusText: 'Service Unavailable' });
    await failPromise;
    fixture.detectChanges();

    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));
  });

  it('switches modes, toggles token visibility, and clears token from UI', async () => {
    gatewayFacade.applyConfig({
      mode: 'staging',
      baseUrl: DEFAULT_GATEWAY_BASE_URL,
      token: 'stg_secret_8888'
    });

    const fixture = TestBed.createComponent(GatewayConfigDialog);
    const component = fixture.componentInstance;
    component.visible.set(true);
    component.onDialogShow();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.body.textContent).toContain('••••••8888');

    const toggleTokenBtn = document.body.querySelector('button[aria-label="Mostrar token"]') as HTMLButtonElement;
    toggleTokenBtn.click();
    fixture.detectChanges();
    const tokenInput = document.body.querySelector('#gw-token') as HTMLInputElement;
    expect(tokenInput.type).toBe('text');

    const mockRadio = document.body.querySelector('input[name="gatewayMode"][value="mock"]') as HTMLInputElement;
    mockRadio.click();
    mockRadio.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const stagingRadio = document.body.querySelector('input[name="gatewayMode"][value="staging"]') as HTMLInputElement;
    stagingRadio.click();
    stagingRadio.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const clearBtn = Array.from(document.body.querySelectorAll('button')).find(btn =>
      btn.textContent?.includes('Limpar token')
    ) as HTMLButtonElement;
    clearBtn.click();
    fixture.detectChanges();

    expect(gatewayFacade.hasToken()).toBe(false);
    expect(gatewayFacade.mode()).toBe('mock');
  });

  it('shows accessible warning only when staging mode is selected without a token and omits Authorization when testing empty draft token', async () => {
    gatewayFacade.applyConfig({
      mode: 'staging',
      baseUrl: DEFAULT_GATEWAY_BASE_URL,
      token: 'stg_secret_8888'
    });

    const fixture = TestBed.createComponent(GatewayConfigDialog);
    const component = fixture.componentInstance;
    component.visible.set(true);
    component.onDialogShow();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.body.textContent).not.toContain('Staging sem Bearer token');

    component.onTokenInput({ target: { value: '   ' } } as unknown as Event);
    fixture.detectChanges();
    const warning = document.body.querySelector('div[role="status"]');
    expect(warning?.textContent).toContain('Staging sem Bearer token');

    const healthPromise = component.verifyStagingHealth();
    const req = httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/health`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({ status: 'ok', environment: 'staging' });
    await healthPromise;
    fixture.detectChanges();

    expect(gatewayFacade.getTokenSnapshot()).toBe('stg_secret_8888');

    const mockRadio = document.body.querySelector('input[name="gatewayMode"][value="mock"]') as HTMLInputElement;
    mockRadio.click();
    mockRadio.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(document.body.textContent).not.toContain('Staging sem Bearer token');
  });
});
