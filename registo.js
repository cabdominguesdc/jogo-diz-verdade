// =====================================================================
//  DIZ LÁ A VERDADE! — registo dos jogos e envio por email
//  Jogo criado por Sandra Domingues
//  ---------------------------------------------------------------------
//  • Cada jogo terminado fica guardado na pasta registos/
//      - registos/AAAA-MM-DD_HHMM_SALA.json  (registo completo)
//      - registos/jogos.csv                 (uma linha por jogador, abre no Excel)
//  • Se quem criou a sala indicou um email e o SMTP estiver configurado
//    (config.json ou variáveis de ambiente), o pódio é enviado por email.
//  Sem dependências: o cliente SMTP usa apenas os módulos do Node.js.
// =====================================================================
'use strict';

const fs = require('fs');
const path = require('path');
const net = require('net');
const tls = require('tls');

const AUTORA = 'Sandra Domingues';
const DIR = path.join(__dirname, 'registos');

// ---------------------------------------------------------------- configuração
function smtpConfig() {
  let c = {};
  try { c = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8')).smtp || {}; } catch (e) { /* sem config.json */ }
  const E = process.env;
  const port = Number(E.SMTP_PORT || c.porta || 465);
  const cfg = {
    host: E.SMTP_HOST || c.servidor,
    port,
    secure: String(E.SMTP_SEGURO ?? c.seguro ?? (port === 465)) === 'true',
    user: E.SMTP_USER || c.utilizador,
    pass: E.SMTP_PASS || c.palavraPasse,
    from: E.SMTP_FROM || c.remetente || E.SMTP_USER || c.utilizador,
  };
  return cfg.host ? cfg : null;
}

// ---------------------------------------------------------------- cliente SMTP mínimo
function smtpSend(cfg, { to, subject, html, text }) {
  return new Promise((resolve, reject) => {
    let sock, buf = '', lines = [];
    const responses = [], waiters = [];
    const done = (err) => { clearTimeout(timer); try { sock.end(); } catch (e) {} err ? reject(err) : resolve(); };
    const timer = setTimeout(() => done(new Error('O servidor de email não respondeu a tempo.')), 25000);
    const onData = (d) => {
      buf += d.toString('utf8');
      let i;
      while ((i = buf.indexOf('\r\n')) >= 0) {
        const l = buf.slice(0, i); buf = buf.slice(i + 2); lines.push(l);
        if (/^\d{3}( |$)/.test(l)) {                       // última linha da resposta
          const r = { code: Number(l.slice(0, 3)), text: lines.join('\n') }; lines = [];
          const w = waiters.shift(); if (w) w(r); else responses.push(r);
        }
      }
    };
    const attach = (s) => { sock = s; s.on('data', onData); s.on('error', (e) => done(e)); };
    const read = () => new Promise((r) => { const x = responses.shift(); if (x) r(x); else waiters.push(r); });
    const cmd = async (line, ok) => {
      if (line != null) sock.write(`${line}\r\n`);
      const r = await read();
      if (!ok.includes(r.code)) throw new Error(`SMTP: ${r.text}`);
      return r;
    };
    const addr = (s) => (String(s).match(/<([^>]+)>/) || [null, s])[1].trim();

    (async () => {
      attach(cfg.secure ? tls.connect({ host: cfg.host, port: cfg.port, servername: cfg.host }) : net.connect({ host: cfg.host, port: cfg.port }));
      await cmd(null, [220]);
      let ehlo = await cmd('EHLO diz-la-a-verdade', [250]);
      if (!cfg.secure && /STARTTLS/i.test(ehlo.text)) {
        await cmd('STARTTLS', [220]);
        sock.removeListener('data', onData);
        attach(tls.connect({ socket: sock, servername: cfg.host }));
        ehlo = await cmd('EHLO diz-la-a-verdade', [250]);
      }
      if (cfg.user) await cmd(`AUTH PLAIN ${Buffer.from(`\0${cfg.user}\0${cfg.pass || ''}`).toString('base64')}`, [235]);
      await cmd(`MAIL FROM:<${addr(cfg.from)}>`, [250]);
      await cmd(`RCPT TO:<${addr(to)}>`, [250, 251]);
      await cmd('DATA', [354]);
      sock.write(`${buildMessage(cfg.from, to, subject, html, text)}\r\n.\r\n`);
      await cmd(null, [250]);
      await cmd('QUIT', [221]).catch(() => {});
      done();
    })().catch(done);
  });
}

function buildMessage(from, to, subject, html, text) {
  const b64 = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/.{76}/g, '$&\r\n');
  const enc = (s) => `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`;
  const fromHdr = /</.test(from) ? from : `${enc('Diz lá a verdade!')} <${from}>`;
  const bnd = `dlv_${Date.now().toString(36)}`;
  return [
    `From: ${fromHdr}`, `To: <${to}>`, `Subject: ${enc(subject)}`,
    `Date: ${new Date().toUTCString()}`, `Message-ID: <${bnd}@diz-la-a-verdade>`,
    'MIME-Version: 1.0', `Content-Type: multipart/alternative; boundary="${bnd}"`, '',
    `--${bnd}`, 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', b64(text),
    `--${bnd}`, 'Content-Type: text/html; charset=utf-8', 'Content-Transfer-Encoding: base64', '', b64(html),
    `--${bnd}--`,
  ].join('\r\n');
}

// ---------------------------------------------------------------- conteúdo do email
const escH = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dataPT = (d) => d.toLocaleString('pt-PT', { timeZone: 'Europe/Lisbon', dateStyle: 'long', timeStyle: 'short' });
const MOTIVO = { pontos: 'alguém chegou à meta de pontos', terminado: 'o grupo votou para terminar', perguntas: 'acabaram-se as perguntas' };

function emailContent(rec) {
  // no jogo por equipas, o pódio mostra as equipas
  const R = rec.equipas ? rec.equipas.map((t) => ({ nome: t.name, pontos: t.total })) : rec.classificacao, medal = ['🥇', '🥈', '🥉'];
  const pod = (i) => R[i] ? `<td align="center" valign="bottom" style="padding:0 6px;width:33%">
      <div style="font-size:30px">${medal[i]}</div>
      <div style="font:bold 16px Arial,sans-serif;color:#fff7e8">${escH(R[i].nome)}</div>
      <div style="font:13px Arial,sans-serif;color:#f6c445;margin-bottom:6px">${R[i].pontos} pontos</div>
      <div style="background:${['#f6c445', '#dfe6ee', '#e9a46a'][i]};height:${[110, 80, 60][i]}px;border-radius:10px 10px 0 0;font:bold 30px Arial,sans-serif;color:#2b1a12;line-height:${[110, 80, 60][i]}px">${R[i].posicao}</div></td>` : '<td></td>';
  const rows = R.map((p) => `<tr><td valign="top" style="padding:7px 10px;border-bottom:1px solid #eadcc2">${p.posicao}.º</td><td style="padding:7px 10px;border-bottom:1px solid #eadcc2"><b>${escH(p.nome)}</b>${p.equipa ? ` <span style="color:#7a6656">· ${escH(p.equipa)}</span>` : ''}${p.mensagem ? `<br><span style="color:#7a6656;font-size:13px">${escH(p.mensagem)}</span>` : ''}</td><td align="right" style="padding:7px 10px;border-bottom:1px solid #eadcc2">${p.pontos}</td></tr>`).join('');
  const teams = rec.equipas ? `<h3 style="color:#b3202e;font-family:Arial,sans-serif">👥 Equipas e constituição</h3><table width="100%" cellspacing="0" style="font:15px Arial,sans-serif;color:#2b1a12">${rec.equipas.map((t, i) => `<tr><td style="padding:6px 10px">${medal[(t.pos || i + 1) - 1] || `${t.pos || i + 1}.º`} <b>${escH(t.name)}</b> (${t.size})<br><small style="color:#7a6656">${(t.membros || []).map((m) => `${escH(m.name)} ${m.score}`).join(' · ')}</small></td><td align="right" valign="top" style="padding:6px 10px">${t.total} pts${t.bonus ? ` <small style="color:#7a6656">(+${t.bonus} bónus)</small>` : ''}</td></tr>`).join('')}</table>` : '';
  const momentos = rec.momentos && rec.momentos.length ? `<h3 style="color:#b3202e;font-family:Arial,sans-serif">✨ Os melhores momentos da noite</h3>${rec.momentos.map((m) => `<p style="font:15px Arial,sans-serif;color:#2b1a12;margin:6px 0">${m.icon} <b>${escH(m.titulo)}</b> — ${escH(m.texto)}</p>`).join('')}` : '';
  const titles = rec.titulos.length ? `<h3 style="color:#b3202e;font-family:Arial,sans-serif">🎖️ Títulos da noite</h3>${rec.titulos.map((t) => `<p style="font:15px Arial,sans-serif;color:#2b1a12;margin:6px 0">${t.icon} <b>${escH(t.title)}:</b> ${escH(t.name)} <span style="color:#7a6656">— ${escH(t.why)}</span></p>`).join('')}` : '';

  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f3ead8">
  <table width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:20px 10px">
  <table width="560" cellspacing="0" cellpadding="0" style="max-width:560px;width:100%;background:#fff7e8;border-radius:16px;overflow:hidden">
    <tr><td style="background:#0d3b2c;padding:26px 20px 10px;text-align:center">
      <div style="font:bold 32px Arial Black,Arial,sans-serif;color:#f6c445">🎄 DIZ LÁ A VERDADE!</div>
      <div style="font:16px Arial,sans-serif;color:#fff7e8;margin-top:6px">Resultados do jogo · ${escH(dataPT(new Date(rec.terminado)))}</div>
      <table width="100%" cellspacing="0" style="margin-top:20px"><tr>${pod(1)}${pod(0)}${pod(2)}</tr></table>
    </td></tr>
    <tr><td style="padding:20px 24px;font:15px Arial,sans-serif;color:#2b1a12">
      <p style="margin:0 0 12px">🏆 Parabéns ${rec.equipas ? 'à' : 'a'} <b>${escH(R[0] ? R[0].nome : '')}</b>! O jogo terminou porque ${MOTIVO[rec.motivo] || 'chegou ao fim'}.<br>
      <span style="color:#7a6656">${rec.jogadores} jogadores · ${rec.rondas} perguntas · tema ${escH(rec.tema || 'Natal')} · sala ${escH(rec.sala)}</span></p>
      ${teams}
      <h3 style="color:#b3202e;font-family:Arial,sans-serif">📋 Classificação${rec.equipas ? ' individual' : ''}</h3>
      <table width="100%" cellspacing="0" style="font:15px Arial,sans-serif;color:#2b1a12">${rows}</table>
      ${momentos}${titles}
    </td></tr>
    <tr><td style="background:#b3202e;color:#fff;text-align:center;padding:14px;font:13px Arial,sans-serif">
      «Diz lá a verdade!» · jogo criado por ${AUTORA}</td></tr>
  </table></td></tr></table></body></html>`;

  const text = [
    'DIZ LÁ A VERDADE! — Resultados do jogo', dataPT(new Date(rec.terminado)), '',
    ...R.map((p) => `${p.posicao}.º ${p.nome} — ${p.pontos} pontos${p.equipa ? ` (${p.equipa})` : ''}${p.mensagem ? ` · ${p.mensagem}` : ''}`),
    ...(rec.equipas ? ['', 'Equipas:', ...rec.equipas.map((t) => `${t.name}: ${t.total} pontos`)] : []),
    ...(rec.titulos.length ? ['', 'Títulos da noite:', ...rec.titulos.map((t) => `${t.title}: ${t.name}`)] : []),
    '', `«Diz lá a verdade!» · jogo criado por ${AUTORA}`,
  ].join('\n');
  return { html, text, subject: `🏆 Resultados do «Diz lá a verdade!» — vencedor: ${R[0] ? R[0].nome : ''}` };
}

// ---------------------------------------------------------------- guardar e enviar
const csvCell = (v) => { const s = String(v ?? ''); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

function guardar(rec) {
  fs.mkdirSync(DIR, { recursive: true });
  const d = new Date(rec.terminado);
  const stamp = d.toLocaleString('sv-SE', { timeZone: 'Europe/Lisbon' }).slice(0, 16).replace(' ', '_').replace(':', '');
  fs.writeFileSync(path.join(DIR, `${stamp}_${rec.sala}.json`), JSON.stringify(rec, null, 2));
  const csv = path.join(DIR, 'jogos.csv');
  const head = !fs.existsSync(csv) ? '﻿data;sala;posicao;nome;pontos;equipa;motivo\n' : '';
  const local = d.toLocaleString('pt-PT', { timeZone: 'Europe/Lisbon' });
  fs.appendFileSync(csv, head + rec.classificacao.map((p) => [local, rec.sala, p.posicao, p.nome, p.pontos, p.equipa || '', rec.motivo].map(csvCell).join(';')).join('\n') + '\n');
}

/** Guarda o registo e, se possível, envia o email. Devolve o estado do envio. */
async function registarJogo(rec, email) {
  try { guardar(rec); } catch (e) { console.error('Não foi possível guardar o registo:', e.message); }
  if (!email) return 'sem-email';
  const cfg = smtpConfig();
  if (!cfg) { console.warn('Email não enviado: falta configurar o SMTP (ver LEIA-ME).'); return 'sem-config'; }
  try {
    await smtpSend(cfg, { to: email, ...emailContent(rec) });
    console.log(`Resultados da sala ${rec.sala} enviados para ${email}`);
    return 'enviado';
  } catch (e) {
    console.error(`Falha ao enviar email (${rec.sala}):`, e.message);
    return 'erro';
  }
}

module.exports = { registarJogo, AUTORA, emailContent, smtpSend };
