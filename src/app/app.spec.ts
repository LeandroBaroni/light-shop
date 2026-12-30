import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import Aura from '@primeuix/themes/aura';
import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), MessageService, providePrimeNG({ theme: { preset: Aura } })]
    }).compileComponents();
  });

  it('creates the LightShop shell with semantic landmarks', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(fixture.componentInstance).toBeTruthy();
    expect(compiled.querySelector('header')).toBeTruthy();
    expect(compiled.querySelector('main#main-content')).toBeTruthy();
    expect(compiled.querySelector('footer')).toBeTruthy();
    expect(compiled.textContent).toContain('LightShop');
    expect(compiled.textContent).toContain('Modo Mock Local');
  });

  it('provides accessible skip link and header action buttons', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    const skipLink = compiled.querySelector('a.ls-skip-link');
    expect(skipLink?.getAttribute('href')).toBe('#main-content');

    const cartBtn = Array.from(compiled.querySelectorAll('button')).find(btn =>
      btn.getAttribute('aria-label')?.includes('Abrir carrinho')
    );
    expect(cartBtn).toBeTruthy();
  });
});
