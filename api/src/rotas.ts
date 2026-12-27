import { Body, CanActivate, Controller, ExecutionContext, Get, HttpException,
  Injectable, Post, Req, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { authenticator } from 'otplib';
import { db, permitido } from './db';

const txt = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
const ip = (req: any) => req.headers['x-forwarded-for'] ?? req.ip;

@Injectable()
export class Equipe implements CanActivate {
  constructor(private jwt: JwtService) {}
  canActivate(ctx: ExecutionContext) {
    const h = ctx.switchToHttp().getRequest().headers.authorization ?? '';
    try { this.jwt.verify(h.replace('Bearer ', '')); return true; }
    catch { return false; }
  }
}

@Controller('api')
export class Rotas {
  constructor(private jwt: JwtService) {}

  @Post('login')
  async login(@Body() b: any, @Req() req: any) {
    if (!(await permitido(`login:${ip(req)}`, 5, 300)))
      throw new HttpException('Muitas tentativas', 429);
    const u = await db.usuario.findUnique({
      where: { email: txt(b?.email, 120) } });
    const ok = u && (await argon2.verify(u.senhaHash, String(b?.senha)))
      && authenticator.check(txt(b?.codigo, 6), u.totp);
    if (!u || !ok) throw new HttpException('Dados inválidos', 401);
    return { token: this.jwt.sign({ sub: u.id, papel: u.papel }) };
  }

  @Get('programacao')
  programacao() {
    return db.programa.findMany({
      where: { startsAt: { gte: new Date() } },
      orderBy: { startsAt: 'asc' }, take: 30 });
  }

  @Post('programacao') @UseGuards(Equipe)
  criar(@Body() b: any) {
    if (!txt(b?.titulo, 100) || Number.isNaN(Date.parse(b?.startsAt)))
      throw new HttpException('Informe titulo e startsAt válidos', 400);
    return db.programa.create({ data: { titulo: txt(b?.titulo, 100),
      descricao: txt(b?.descricao, 500), startsAt: new Date(b?.startsAt) } });
  }

  @Post('oracao')
  async orar(@Body() b: any, @Req() req: any) {
    if (!(await permitido(`oracao:${ip(req)}`, 3, 600)))
      throw new HttpException('Aguarde alguns minutos', 429);
    const nome = txt(b?.nome, 60), pedido = txt(b?.pedido, 1000);
    if (!nome || !pedido || b?.consentimento !== true)
      throw new HttpException('Preencha e aceite os termos', 400);
    await db.pedidoOracao.create({
      data: { nome, pedido, contato: txt(b?.contato, 80) } });
    return { ok: true };
  }

  @Get('oracao') @UseGuards(Equipe)
  listar() {
    return db.pedidoOracao.findMany({
      orderBy: { createdAt: 'desc' }, take: 100 });
  }

  @Get('agora')
    async agora() {
      try {
        const r = await fetch('http://icecast:8000/status-json.xsl');
        const { icestats } = (await r.json()) as any;
        const s = [icestats.source].flat()
        .find((f: any) => f?.listenurl?.endsWith('/radio.mp3'));
        return { noAr: !!s, titulo: s?.title ?? '', // desconta o ffmpeg do HLS, que também conta como ouvinte
        ouvintes: Math.max(0, (s?.listeners ?? 0) - 1) };
      } catch { return { noAr: false, titulo: '', ouvintes: 0 }; }
    }
}
