import type { SetoresRepository } from './avisos.setores.repository.js';

export class SetoresService {
  constructor(private readonly repository: SetoresRepository) {}

  list() {
    return this.repository.list();
  }
}
