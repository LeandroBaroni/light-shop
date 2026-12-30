import { TestBed } from '@angular/core/testing';
import { DEFAULT_GATEWAY_BASE_URL, GatewaySessionService } from './gateway-session.service';

describe('GatewaySessionService', () => {
  let service: GatewaySessionService;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(GatewaySessionService);
  });

  it('starts in transparent mock mode with no token and default staging URL', () => {
    expect(service.mode()).toBe('mock');
    expect(service.isMockMode()).toBe(true);
    expect(service.hasToken()).toBe(false);
    expect(service.baseUrl()).toBe(DEFAULT_GATEWAY_BASE_URL);
  });

  it('keeps staging token only in memory and never persists to Web Storage', () => {
    service.setToken('stg_demo_token_9876');
    service.setMode('staging');

    expect(service.hasToken()).toBe(true);
    expect(service.maskedToken()).toBe('••••••9876');
    expect(service.isStagingMode()).toBe(true);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('clears token and safely falls back to mock mode', () => {
    service.setToken('stg_demo_token_1234');
    service.setMode('staging');
    service.clearToken();

    expect(service.hasToken()).toBe(false);
    expect(service.maskedToken()).toBe('');
    expect(service.mode()).toBe('mock');
  });

  it('normalizes trailing slashes in public base URL', () => {
    service.setBaseUrl('https://www.juntosefaz.com.br/gateway/api/v1///');
    expect(service.baseUrl()).toBe('https://www.juntosefaz.com.br/gateway/api/v1');
  });
});
