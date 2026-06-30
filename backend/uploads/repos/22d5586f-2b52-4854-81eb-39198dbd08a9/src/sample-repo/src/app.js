import { utils } from './utils';

export class Service {
  constructor(x) { this.x = x; }
  run() { return utils.compute(this.x); }
}

export function bootstrap() {
  const s = new Service(1);
  return s.run();
}
