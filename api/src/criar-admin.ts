// Uso: docker compose exec api npm run criar-admin -- email "senha longa"
import * as argon2 from 'argon2';
import { authenticator } from 'otplib';
import { db } from './db';

async function main() {
    const [email, senha] = process.argv.slice(2);
    if (!email || !senha || senha.length < 12)
      throw new Error('Informe e-mail e senha com 12 ou mais caracteres');
    const totp = authenticator.generateSecret();
    await db.usuario.create({ data: { email, totp, papel: 'ADMIN',
      senhaHash: await argon2.hash(senha, { type: argon2.argon2id }) } });
    console.log('Cadastre no Google Authenticator a chave:', totp);
    process.exit(0);
}
main();
