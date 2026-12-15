// Real-time multiplayer: the pieces a live match needs, written against interfaces so a server can be plugged in
// (docs/MULTIPLAYER.md has the plan for deploying one). A live match is a duel played in lockstep: both players, and
// anyone watching, run the same deterministic simulation from the same starting state, and only commands travel, each
// stamped with the simulation step it applies at (the same actions a replay records). The server is the authority:
// it runs the match itself, checks every command (the right side, legal in the game as it stands), stamps it a little
// ahead so every client can apply it on time, and is the only one that says who won. Ranked play depends on that.
//
// Here: the message protocol, the `MatchService` and `Transport` interfaces, the authority (`MatchAuthority`), the
// client (`LockstepClient`), and an in-memory transport that joins them on one device. They run in the tests (two
// players and a spectator kept in step, a cheat refused, a dropped player brought back). The game offers no online
// play until a real service exists: nothing here pretends to be online, and no players or rankings are invented.
import type { State } from './sim';
import { step, STEP } from './sim';
import { applyOp, isOp, type Op } from './replay';

export type Side = 'attack' | 'defend';
/** A player's move: an action (replay.ts's), when it applies (a simulation step), and by whom. */
export interface Command { tick: number; side: Side; op: Op; args: unknown[] }

/** What a client sends. */
export type ClientMsg =
  | { t: 'command'; op: Op; args: unknown[] }
  | { t: 'resume'; matchId: string; token: string; tick: number };
/** What the server sends. */
export type ServerMsg =
  | { t: 'start'; matchId: string; side: Side | 'spectator'; token: string; state: string }
  | { t: 'commands'; upTo: number; cmds: Command[] }
  | { t: 'refused'; op: Op; reason: string }
  | { t: 'resync'; tick: number; state: string; cmds: Command[] }
  | { t: 'end'; winner: Side; reason: string };

export interface Transport { send(m: ClientMsg): void; onMessage(f: (m: ServerMsg) => void): void; close(): void }

/** The online service a live match needs (none ships with the game: see docs/MULTIPLAYER.md). */
export interface MatchService {
  /** A private room: its code, for a friend to join. */ createRoom(side: Side): Promise<{ room: string; transport: Transport }>;
  /** Join a friend's room. */ joinRoom(room: string): Promise<Transport>;
  /** Wait for an opponent (ranked: by rating, the result counted). */ quickMatch(ranked: boolean): Promise<Transport>;
  /** Watch a match. */ spectate(matchId: string): Promise<Transport>;
  /** Come back to a match after the connection dropped. */ reconnect(matchId: string, token: string, tick: number): Promise<Transport>;
}

/** Which actions each side may take: the infection plays its squads and abilities; the defence everything else. */
export const SIDE_OPS: Record<Side, Op[]> = {
  attack: ['reinforce', 'ability'],
  defend: ['place', 'retarget', 'level', 'borrow', 'cancel', 'sell', 'repair', 'buy', 'send', 'fever', 'abx', 'priority', 'start'],
};

/** Did an action go through? (Each says so its own way: true, energy paid or given back, or -1, 0 or false.) */
const succeeded = (r: unknown) => r !== false && r !== 0 && r !== -1 && r != null;

/** Steps a command is stamped ahead of the authority's clock, so it reaches every client before it is due. */
export const LEAD = 6;

/** The server's side of a match: it runs the game, checks each command on a copy (so one that fails changes
 *  nothing), stamps the accepted ones, and sends them out each tick. */
export class MatchAuthority {
  s: State;
  log: Command[] = [];
  private pending: Command[] = [];
  private clients = new Map<string, { side: Side | 'spectator'; deliver: (m: ServerMsg) => void; token: string }>();
  constructor(readonly matchId: string, start: State) { this.s = JSON.parse(JSON.stringify(start)) as State; }
  private startJson = '';
  /** A client joins as a side (one each) or to watch; it gets the match as it stands and every command so far. */
  join(id: string, side: Side | 'spectator', deliver: (m: ServerMsg) => void): string {
    if (side !== 'spectator' && [...this.clients.values()].some((c) => c.side === side)) throw new Error(`The ${side} side is taken.`);
    if (!this.startJson) this.startJson = JSON.stringify(this.s);
    const token = `${this.matchId}:${id}:${this.clients.size + 1}`;
    this.clients.set(id, { side, deliver, token });
    deliver({ t: 'start', matchId: this.matchId, side, token, state: this.startJson });
    if (this.log.length || this.pending.length) { deliver({ t: 'commands', upTo: this.s.ticks ?? 0, cmds: [...this.log, ...this.pending] }); }
    return token;
  }
  /** A command from a client: refused unless it is its side's to make and the game accepts it now. */
  receive(id: string, m: ClientMsg) {
    const c = this.clients.get(id);
    if (!c) return;
    if (m.t === 'resume') {
      if (m.token !== c.token) return;
      c.deliver({ t: 'resync', tick: this.s.ticks ?? 0, state: JSON.stringify(this.s), cmds: this.pending });
      return;
    }
    const why = c.side === 'spectator' ? 'Spectators watch.' : !isOp(m.op) || !SIDE_OPS[c.side].includes(m.op) ? 'Not your side\'s move.' : null;
    if (why) { c.deliver({ t: 'refused', op: m.op, reason: why }); return; }
    const trial = JSON.parse(JSON.stringify(this.s)) as State;
    if (!succeeded(applyOp(trial, m.op, m.args))) { c.deliver({ t: 'refused', op: m.op, reason: 'Not allowed now.' }); return; }
    this.pending.push({ tick: (this.s.ticks ?? 0) + LEAD, side: c.side as Side, op: m.op, args: m.args });
  }
  /** One step of the match: commands due are applied, then the game steps; every client hears what is new. */
  tick() {
    const due = (this.s.ticks ?? 0);
    const now = this.pending.filter((x) => x.tick <= due);
    this.pending = this.pending.filter((x) => x.tick > due);
    for (const x of now) applyOp(this.s, x.op, x.args);
    this.log.push(...now);
    step(this.s, STEP);
    const fresh = this.pending.filter((x) => !this.sent.has(x));
    for (const x of fresh) this.sent.add(x);
    for (const c of this.clients.values()) c.deliver({ t: 'commands', upTo: this.s.ticks ?? 0, cmds: fresh });
    if (this.s.phase === 'victory' || this.s.phase === 'defeat') {
      const winner: Side = this.s.phase === 'defeat' ? 'attack' : 'defend';
      for (const c of this.clients.values()) c.deliver({ t: 'end', winner, reason: winner === 'attack' ? 'The organ fell.' : 'The organ held.' });
    }
  }
  private sent = new Set<Command>();
  /** A client gone (its connection dropped): it can come back with its token. */
  drop(id: string) { const c = this.clients.get(id); if (c) c.deliver = () => { /* nowhere to send */ }; }
  rejoin(id: string, deliver: (m: ServerMsg) => void) { const c = this.clients.get(id); if (c) c.deliver = deliver; }
}

/** A player's (or a spectator's) copy of the match: it steps only as far as the server has said, applying each
 *  command at its step, so every copy stays the same game. */
export class LockstepClient {
  s: State | null = null;
  side: Side | 'spectator' | null = null;
  token = ''; matchId = '';
  winner: Side | null = null;
  refused: string[] = [];
  private queue: Command[] = [];
  private allowed = 0;
  constructor(private transport: Transport) { transport.onMessage((m) => this.hear(m)); }
  private hear(m: ServerMsg) {
    if (m.t === 'start') { this.s = JSON.parse(m.state) as State; this.side = m.side; this.token = m.token; this.matchId = m.matchId; }
    else if (m.t === 'commands') { this.queue.push(...m.cmds); this.allowed = Math.max(this.allowed, m.upTo); this.catchUp(); }
    else if (m.t === 'resync') { this.s = JSON.parse(m.state) as State; this.queue = [...m.cmds]; this.allowed = m.tick; }
    else if (m.t === 'refused') this.refused.push(`${m.op}: ${m.reason}`);
    else if (m.t === 'end') this.winner = m.winner;
  }
  /** Step on to where the server has reached. */
  catchUp() {
    const s = this.s;
    if (!s) return;
    while ((s.ticks ?? 0) < this.allowed) {
      const t = s.ticks ?? 0;
      for (const c of this.queue.filter((x) => x.tick <= t)) applyOp(s, c.op, c.args);
      this.queue = this.queue.filter((x) => x.tick > t);
      step(s, STEP);
    }
  }
  /** Ask to make a move (it happens when the server stamps it, a few steps on). */
  command(op: Op, args: unknown[]) { this.transport.send({ t: 'command', op, args }); }
  /** After a dropped connection: ask for the match as it stands now. */
  resume() { if (this.s) this.transport.send({ t: 'resume', matchId: this.matchId, token: this.token, tick: this.s.ticks ?? 0 }); }
}

/** One device standing in for the network: a transport to an authority, for tests and for the AI opponent. */
export function localTransport(auth: MatchAuthority, id: string, side: Side | 'spectator'): { transport: Transport; drop: () => void; reconnect: () => void } {
  let listener: ((m: ServerMsg) => void) | null = null;
  const inbox: ServerMsg[] = [];
  // (what arrives before anyone listens waits, in order)
  const deliver = (m: ServerMsg) => { if (listener) listener(m); else inbox.push(m); };
  const transport: Transport = {
    send: (m) => auth.receive(id, m),
    onMessage: (f) => { listener = f; for (const m of inbox.splice(0)) f(m); },
    close: () => auth.drop(id),
  };
  auth.join(id, side, deliver);
  return { transport, drop: () => auth.drop(id), reconnect: () => auth.rejoin(id, deliver) };
}
