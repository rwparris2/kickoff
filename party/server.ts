import type * as Party from 'partykit/server'
import { onConnect } from 'y-partykit'

// Yjs sync server for Kickoff boards. Each board (room) is one Y.Doc; clients
// connect over WebSocket and the server relays + persists the CRDT state.
// Deploys to Cloudflare via `npm run party:deploy` (see partykit.json).
export default class KickoffServer implements Party.Server {
  constructor(readonly room: Party.Room) {}

  onConnect(conn: Party.Connection) {
    return onConnect(conn, this.room, {
      // Persist the document to the room's durable storage so late joiners
      // and server restarts retain the board state.
      persist: { mode: 'snapshot' },
    })
  }
}
