import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { Chat } from './chat';
import { Equipe, Rotas } from './rotas';

@Module({
   imports: [JwtModule.register({ secret: process.env.JWT_SECRET,
     signOptions: { expiresIn: '8h' } })],
   controllers: [Rotas],
   providers: [Chat, Equipe],
})
class App {}

NestFactory.create(App).then((app) => app.listen(4000, '0.0.0.0'));
