export const lifetime = 120;
export const challengeAction = 'pair_create';
export const pairId = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
export const secret = /^[a-f0-9]{64}$/;
export const loopback = (hostname:string) => ['localhost','127.0.0.1','[::1]'].includes(hostname);

export type Selection = { selected:string; details:boolean; seq:number };
export type PairState = Selection & {
  state:'open'|'waiting'|'active';
  expires:number;
  code?:string;
};
export type Host = PairState & { id:string; host:string; invite:string; serverTime:number };
export type Phone = PairState & { phone:string; serverTime:number };
export type Credentials = { id:string; key:string };

export function parseInvitation(hash:string) {
  const parts = hash.slice(1).split('.');
  if (parts.length !== 2 || !pairId.test(parts[0]!) || !secret.test(parts[1]!)) return;
  return { id:parts[0]!, key:parts[1]! };
}

export function selection(body:Record<string,unknown>):body is Selection {
  return typeof body.selected === 'string' && typeof body.details === 'boolean' &&
    typeof body.seq === 'number' && Number.isSafeInteger(body.seq) && body.seq > 0;
}
