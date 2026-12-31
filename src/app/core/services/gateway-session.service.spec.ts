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
    expect(service.maskedToken()).toBe('');
    expect(service.baseUrl()).toBe(DEFAULT_GATEWAY_BASE_URL);
  });

  it('keeps staging token only in memory, masks short and long tokens, and never persists to Web Storage', () => {
    service.setToken('1234');
    expect(service.maskedToken()).toBe('••••');

    service.setToken('stg_demo_token_9876');
    service.setMode('staging');

    expect(service.hasToken()).toBe(true);
    expect(service.maskedToken()).toBe('••••••9876');
    expect(service.isStagingMode()).toBe(true);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('clears token in both staging and mock modes', () => {
    service.setToken('stg_demo_token_1234');
    service.setMode('staging');
    service.clearToken();

    expect(service.hasToken()).toBe(false);
    expect(service.maskedToken()).toBe('');
    expect(service.mode()).toBe('mock');

    service.setToken('temp');
    service.clearToken();
    expect(service.mode()).toBe('mock');
  });

  it('normalizes trailing slashes and falls back to default URL when empty', () => {
    service.setBaseUrl('https://www.juntosefaz.com.br/gateway/api/v1///');
    expect(service.baseUrl()).toBe('https://www.juntosefaz.com.br/gateway/api/v1');

    service.setBaseUrl('   ');
    expect(service.baseUrl()).toBe(DEFAULT_GATEWAY_BASE_URL);
  });
});
