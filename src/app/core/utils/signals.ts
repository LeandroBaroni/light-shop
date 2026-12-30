import { linkedSignal, Resource, resourceFromSnapshots, ResourceSnapshot } from '@angular/core';

/**
 * Envolve um `Resource` para preservar o último valor válido enquanto uma nova
 * requisição está em carregamento (`loading`), evitando que a interface pisque
 * ou exiba `undefined` quando os sinais reativos de entrada mudam.
 *
 * @template T Tipo do dado retornado pelo recurso.
 * @param input Recurso original (ex.: `httpResource`, `resource` ou `rxResource`).
 * @returns Um novo `Resource<T>` somente leitura derivado do `snapshot` do recurso
 * original, mantendo `value` preenchido durante o estado `'loading'` caso o
 * estado anterior não seja `'error'`.
 *
 * @remarks
 * - Como utiliza `resourceFromSnapshots`, o recurso retornado expõe apenas a
 *   interface de leitura (`value`, `isLoading`, `error`, `status`, `hasValue`,
 *   `snapshot`). Métodos imperativos (`reload`, `set`, `update`) e metadados
 *   específicos de `httpResource` (`headers`, `statusCode`, `progress`) continuam
 *   acessíveis apenas na referência original (`input`).
 * - Se o estado anterior tiver falhado (`status === 'error'`), o snapshot atual
 *   é repassado sem manter valor antigo.
 *
 * @example
 * ```ts
 * import { Component, signal } from '@angular/core';
 * import { httpResource } from '@angular/common/http';
 * import { resourceWithPreviousValue } from './resource-with-previous-value';
 *
 * interface User {
 *   id: number;
 *   name: string;
 * }
 *
 * @Component({
 *   selector: 'app-user-profile',
 *   template: `
 *     @if (user.isLoading()) {
 *       <span class="badge">Atualizando...</span>
 *     }
 *
 *     @if (user.hasValue()) {
 *       <!-- Mantém os dados do usuário anterior visíveis enquanto carrega o próximo -->
 *       <p>{{ user.value().name }}</p>
 *     } @else if (user.error()) {
 *       <p>Erro ao carregar usuário.</p>
 *     }
 *   `,
 * })
 * export class UserProfileComponent {
 *   readonly userId = signal(1);
 *
 *   // Referência original caso precise chamar reload() ou ler headers/statusCode
 *   private readonly userRequest = httpResource<User>(
 *     () => `/api/users/${this.userId()}`
 *   );
 *
 *   // Versão exibida no template, preservando o último valor válido durante 'loading'
 *   readonly user = resourceWithPreviousValue(this.userRequest);
 *
 *   nextUser(): void {
 *     this.userId.update((id) => id + 1);
 *   }
 * }
 * ```
 */
export function resourceWithPreviousValue<T>(input: Resource<T>): Resource<T> {
  const derived = linkedSignal<ResourceSnapshot<T>, ResourceSnapshot<T>>({
    source: input.snapshot,
    computation: (snap, previous) => {
      const prev = previous?.value;
      if (snap.status === 'loading' && prev && prev.status !== 'error') {
        return { status: 'loading', value: prev.value };
      }
      return snap;
    },
  });
  return resourceFromSnapshots(derived);
}
