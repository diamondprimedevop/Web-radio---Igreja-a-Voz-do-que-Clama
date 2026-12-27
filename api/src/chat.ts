import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway,
  WebSocketServer } from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { createHmac, randomUUID } from 'node:crypto';
import { Server, Socket } from 'socket.io';
import { permitido, redis } from './db';

// Credencial temporária (1 hora) para o servidor TURN
function ice() {
  const user = String(Math.floor(Date.now() / 1000) + 3600);
  const credential = createHmac('sha1', process.env.TURN_SECRET!)
    .update(user).digest('base64');
  const d = process.env.DOMINIO;
  return [{ urls: `stun:${d}:3478` },
          { urls: `turn:${d}:3478`, username: user, credential }];
}

@WebSocketGateway()
export class Chat {
  @WebSocketServer() io!: Server;
  private pendentes = new Map<string, object>();
  private fila = new Map<string, { id: string; nome: string }>();
  private noAr?: string;          // uma ligação por vez
  private estudio?: string;       // socket do apresentador
  constructor(private jwt: JwtService) {}

    private equipe(s: Socket) {
      try { this.jwt.verify(s.handshake.auth?.token); return true; }
      catch { return false; }
    }
    private painel() {
      this.io.to('equipe').emit('painel', {
        pendentes: [...this.pendentes.values()], fila: [...this.fila.values()] });
    }

    async handleConnection(s: Socket) {
      if (this.equipe(s)) { s.join('equipe'); this.painel(); }
      const h = await redis.lrange('chat', 0, -1);
      s.emit('historico', h.map((m) => JSON.parse(m)));
    }
    handleDisconnect(s: Socket) {
      this.fila.delete(s.id);
      if (this.noAr === s.id || this.estudio === s.id) this.encerrar();
      this.painel();
    }

    @SubscribeMessage('mensagem')
    async mensagem(@ConnectedSocket() s: Socket, @MessageBody() b: any) {
      const ip = s.handshake.headers['x-forwarded-for'] ?? s.handshake.address;
      if (!(await permitido(`chat:${ip}`, 10, 60))) return;
      const nome = String(b?.nome ?? '').trim().slice(0, 30);
      const texto = String(b?.texto ?? '').trim().slice(0, 300);
      if (!nome || !texto || this.pendentes.size > 200) return;
      const id = randomUUID();
      this.pendentes.set(id, { id, nome, texto });
      this.painel();
    }

    @SubscribeMessage('moderar')
    async moderar(@ConnectedSocket() s: Socket, @MessageBody() b: any) {
      const m = this.pendentes.get(b?.id);
      if (!this.equipe(s) || !m) return;
      this.pendentes.delete(b.id);
      if (b.aprovar) {
          await redis.rpush('chat', JSON.stringify(m));
          await redis.ltrim('chat', -50, -1);
          await redis.expire('chat', 86400);
          this.io.emit('publicada', m);
        }
        this.painel();
    }

    @SubscribeMessage('pedirLigacao')
    pedir(@ConnectedSocket() s: Socket, @MessageBody() b: any) {
      const nome = String(b?.nome ?? '').trim().slice(0, 30);
      if (!nome || b?.autorizo !== true || this.fila.size > 30) return;
      this.fila.set(s.id, { id: s.id, nome });
      this.painel();
    }

    @SubscribeMessage('atender')
    atender(@ConnectedSocket() s: Socket, @MessageBody() id: string) {
      if (!this.equipe(s) || !this.fila.has(id) || this.noAr) return;
      this.noAr = id;
      this.estudio = s.id;
      s.emit('iceServers', ice());
      this.io.to(id).emit('aceita', ice());
    }

    @SubscribeMessage('encerrar')
    desligar(@ConnectedSocket() s: Socket) {
      if (this.equipe(s)) this.encerrar();
    }
    private encerrar() {
      for (const id of [this.noAr, this.estudio])
        if (id) this.io.to(id).emit('encerrada');
      if (this.noAr) this.fila.delete(this.noAr);
      this.noAr = this.estudio = undefined;
      this.painel();
    }

    // Sinalização WebRTC: só repassa entre apresentador e ouvinte atendido
    @SubscribeMessage('sinal')
    sinal(@ConnectedSocket() s: Socket, @MessageBody() dados: any) {
      const para = s.id === this.noAr ? this.estudio
        : s.id === this.estudio ? this.noAr : undefined;
      if (para) this.io.to(para).emit('sinal', dados);
    }
}
