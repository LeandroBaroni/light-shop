import { resourceFromSnapshots, ResourceSnapshot, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { resourceWithPreviousValue } from './signals';

describe('resourceWithPreviousValue', () => {
  it('preserves previous valid value while loading and drops it after an error snapshot', () => {
    TestBed.runInInjectionContext(() => {
      const source = signal<ResourceSnapshot<string | undefined>>({ status: 'resolved', value: 'first' });
      const wrapped = resourceWithPreviousValue(resourceFromSnapshots(source));

      expect(wrapped.status()).toBe('resolved');
      expect(wrapped.value()).toBe('first');

      source.set({ status: 'loading', value: undefined });
      expect(wrapped.status()).toBe('loading');
      expect(wrapped.value()).toBe('first');

      source.set({ status: 'resolved', value: 'second' });
      expect(wrapped.status()).toBe('resolved');
      expect(wrapped.value()).toBe('second');

      source.set({ status: 'error', error: new Error('boom') });
      expect(wrapped.status()).toBe('error');
      expect(wrapped.error()).toBeInstanceOf(Error);

      source.set({ status: 'loading', value: undefined });
      expect(wrapped.status()).toBe('loading');
      expect(wrapped.value()).toBeUndefined();
    });
  });
});
