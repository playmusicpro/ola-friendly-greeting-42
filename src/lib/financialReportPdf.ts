import { jsPDF } from 'jspdf';
import { PLAY_PRO_LOGO_JPEG, PLAY_PRO_LOGO_RATIO } from './playProLogoData';
import type { FinancialReport } from './financialReport';

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const pc = (v: number) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
const W = 210, M = 14, CW = W - M * 2;
type RGB = [number, number, number];
const INK: RGB = [24, 26, 36], MUTED: RGB = [100, 106, 122], GOLD: RGB = [196, 158, 64], GREEN: RGB = [22, 163, 74], RED: RGB = [220, 38, 38], BLUE: RGB = [37, 99, 235];

function hexOrHsl(color: string): RGB {
  if (color.startsWith('#')) return [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)) as RGB;
  const m = color.match(/([\d.]+)\s+([\d.]+)%\s+([\d.]+)%/);
  if (!m) return MUTED;
  const h = +m[1] / 360, s = +m[2] / 100, l = +m[3] / 100;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t: number) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => Math.round(v * 255)) as RGB;
}

export function generateFinancialReportPdf(report: FinancialReport, artist: string): Blob {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const color = (c: RGB) => doc.setTextColor(...c);
  const text = (t: string, x: number, y: number, size = 9, style: 'normal' | 'bold' = 'normal', c: RGB = INK, opts?: Parameters<typeof doc.text>[3]) => { doc.setFont('helvetica', style); doc.setFontSize(size); color(c); doc.text(t, x, y, opts); };
  const para = (t: string, x: number, y: number, w: number, size = 8.5, maxLines = 4, c: RGB = INK) => { doc.setFont('helvetica', 'normal'); doc.setFontSize(size); color(c); const lines = (doc.splitTextToSize(t, w) as string[]).slice(0, maxLines); doc.text(lines, x, y); return y + lines.length * size * 0.42; };
  const section = (t: string, y: number) => { doc.setFillColor(...GOLD); doc.rect(M, y - 3.2, 1.2, 4.2, 'F'); text(t, M + 3, y, 10.5, 'bold'); return y + 5; };
  const header = (page: number) => {
    doc.setFillColor(245, 246, 250); doc.rect(0, 0, W, 24, 'F'); doc.setDrawColor(...GOLD); doc.setLineWidth(0.6); doc.line(0, 24, W, 24);
    let tx = M; try { const h = 11; doc.addImage(PLAY_PRO_LOGO_JPEG, 'JPEG', M, 6.5, h * PLAY_PRO_LOGO_RATIO, h); tx = M + h * PLAY_PRO_LOGO_RATIO + 4; } catch { tx = M; }
    text('PLAY PRO', tx, 11.5, 12, 'bold'); text('Assistente Pessoal de Gerenciamento Artístico', tx, 16.5, 8, 'normal', MUTED);
    text('Relatório Financeiro', W - M, 11.5, 11, 'bold', INK, { align: 'right' }); text(`Página ${page} de 3`, W - M, 16.5, 8, 'normal', MUTED, { align: 'right' });
  };
  const footer = () => { doc.setDrawColor(225, 228, 235); doc.setLineWidth(0.2); doc.line(M, 284, W - M, 284); text(`Gerado em ${new Date().toLocaleDateString('pt-BR')} pelo Play Pro com base nos dados registrados pelo artista. Valores sujeitos à qualidade dos lançamentos.`, M, 289, 6.8, 'normal', MUTED); };
  const k = report.kpis, ins = report.insights;

  // Página 1
  header(1);
  let y = 33;
  text(artist, M, y, 15, 'bold'); y += 5.5;
  text(`Período analisado: ${report.period.label}`, M, y, 9, 'normal', MUTED); y += 7;
  doc.setFillColor(250, 247, 238); doc.setDrawColor(232, 220, 186); doc.roundedRect(M, y, CW, 18, 2, 2, 'FD');
  text('Resumo executivo', M + 4, y + 5.5, 9, 'bold', GOLD); para(ins.summary, M + 4, y + 10.5, CW - 8, 8.5, 2); y += 24;
  y = section('Indicadores-chave', y);
  const tiles: [string, string, RGB?, string?][] = [
    ['Shows realizados', String(k.showsRealizados)], ['Faturamento bruto', brl(k.faturamento), GREEN],
    ['Custos diretos de show', brl(k.custosShows), RED], ['Despesas gerais e fixas', brl(k.despesasGeraisFixas), RED],
    ['Margem de contribuição', brl(k.margemContribuicao), undefined, `${pc(k.margemContribuicaoPct)} do faturamento`], ['Lucro líquido real', brl(k.lucro), k.lucro >= 0 ? GREEN : RED],
    ['Margem líquida', pc(k.margemLiquidaPct)], ['Ticket médio por show', brl(k.ticketMedio)],
    ['Taxa de sobra', pc(k.taxaSobraPct)], ['Taxa de reserva', pc(k.taxaReservaPct)],
  ];
  const tw = (CW - 3 * 4) / 4 + 0, cols = 4, th = 15;
  const tileW = (CW - (cols - 1) * 3) / cols; void tw;
  tiles.forEach(([label, value, c, sub], i) => {
    const x = M + (i % cols) * (tileW + 3), ty = y + Math.floor(i / cols) * (th + 3);
    doc.setFillColor(255, 255, 255); doc.setDrawColor(225, 228, 235); doc.setLineWidth(0.25); doc.roundedRect(x, ty, tileW, th, 1.6, 1.6, 'FD');
    text(label, x + 3, ty + 5, 7, 'normal', MUTED);
    doc.setFont('helvetica', 'bold'); let size = 10.5; doc.setFontSize(size); while (doc.getTextWidth(value) > tileW - 6 && size > 7) { size -= 0.5; doc.setFontSize(size); }
    text(value, x + 3, sub ? ty + 10 : ty + 11.5, size, 'bold', c ?? INK);
    if (sub) text(sub, x + 3, ty + 13.4, 6.5, 'normal', MUTED);
  });
  y += Math.ceil(tiles.length / cols) * (th + 3) + 5;

  y = section('Evolução mensal: receitas x despesas x lucro líquido', y);
  const chartH = 72, chartTop = y + 2, chartBottom = chartTop + chartH, chartLeft = M + 20, chartW = CW - 20;
  const rows = report.rows;
  const rawMax = Math.max(100, ...rows.flatMap(r => [r.receitas, r.despesas, r.lucro]));
  const rawMin = Math.min(0, ...rows.map(r => r.lucro));
  const niceStep = (v: number) => { const e = 10 ** Math.floor(Math.log10(v)); const f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; };
  const tick = niceStep((rawMax - rawMin) / 4 || 1);
  const minV = Math.floor(rawMin / tick) * tick, maxV = Math.ceil(rawMax / tick) * tick;
  const span = maxV - minV || 1, nTicks = Math.round(span / tick);
  const axisLabel = (v: number) => v === 0 ? 'R$ 0' : Math.abs(v) >= 1000 ? `R$ ${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : `R$ ${v.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`;
  const yOf = (v: number) => chartBottom - (v - minV) / span * chartH;
  doc.setLineWidth(0.15);
  for (let i = 0; i <= nTicks; i++) { const v = minV + tick * i; const gy = yOf(v); doc.setDrawColor(232, 234, 240); doc.line(chartLeft, gy, chartLeft + chartW, gy); text(axisLabel(v), chartLeft - 2, gy + 1, 6.3, 'normal', MUTED, { align: 'right' }); }
  doc.setDrawColor(150, 155, 170); doc.line(chartLeft, yOf(0), chartLeft + chartW, yOf(0));
  const slot = chartW / rows.length, bw = Math.min(7, slot * 0.24), gap = 0.6;
  const bar = (x: number, v: number, c: RGB) => { const top = Math.min(yOf(v), yOf(0)), h = Math.abs(yOf(0) - yOf(v)); doc.setFillColor(...c); doc.rect(x, top, bw, Math.max(h, 0.3), 'F'); };
  rows.forEach((r, i) => {
    const cx = chartLeft + slot * i + slot / 2, x0 = cx - (bw * 3 + gap * 2) / 2;
    bar(x0, r.receitas, GREEN); bar(x0 + bw + gap, r.despesas, RED); bar(x0 + 2 * (bw + gap), r.lucro, r.lucro >= 0 ? BLUE : RED);
    if (rows.length <= 6) text(axisLabel(r.lucro), x0 + 2.5 * bw + 2 * gap, Math.min(yOf(r.lucro), yOf(0)) - 1.2, 6, 'bold', r.lucro >= 0 ? BLUE : RED, { align: 'center' });
    text(r.label, cx, chartBottom + 4, 7, 'normal', MUTED, { align: 'center' });
  });
  let ly = chartBottom + 10, lx = M;
  ([['Receitas', GREEN], ['Despesas', RED], ['Lucro líquido', BLUE]] as [string, RGB][]).forEach(([l, c]) => { doc.setFillColor(...c); doc.rect(lx, ly - 2.4, 3, 3, 'F'); text(l, lx + 4.5, ly, 7.5, 'normal', MUTED); lx += 30; });
  ly += 6;
  // Tabela compacta
  const colsX = [M, M + 40, M + 82, M + 124, M + 160];
  ['Mês', 'Receitas', 'Despesas', 'Lucro', 'Margem'].forEach((h, i) => text(h, colsX[i], ly, 7.5, 'bold', MUTED));
  ly += 1.5; doc.setDrawColor(225, 228, 235); doc.setLineWidth(0.2); doc.line(M, ly, W - M, ly); ly += 3.6;
  const rowH = Math.min(4.2, (280 - ly) / Math.max(1, rows.length));
  rows.forEach(r => {
    text(`${r.label}/${r.month.getFullYear()}`, colsX[0], ly, 7.5); text(brl(r.receitas), colsX[1], ly, 7.5); text(brl(r.despesas), colsX[2], ly, 7.5);
    text(brl(r.lucro), colsX[3], ly, 7.5, 'normal', r.lucro >= 0 ? INK : RED); text(r.receitas > 0 ? pc(r.margem) : 'n/d', colsX[4], ly, 7.5); ly += rowH;
  });
  footer();

  // Página 2
  doc.addPage(); header(2); y = 33;
  y = section('Distribuição das despesas por categoria', y);
  if (!report.distribution.length) { text('Nenhuma despesa registrada no período.', M, y + 2, 8.5, 'normal', MUTED); y += 8; }
  else {
    const dist = report.distribution.slice(0, 10);
    const R = 24, cx = M + R + 2, cy = y + R + 1;
    let ang = -Math.PI / 2;
    dist.forEach(c => {
      const sweep = 2 * Math.PI * c.pct / 100; if (sweep <= 0) return;
      doc.setFillColor(...hexOrHsl(c.color));
      if (sweep >= 2 * Math.PI - 1e-6) { doc.circle(cx, cy, R, 'F'); return; }
      const steps = Math.max(2, Math.ceil(sweep / 0.05));
      const pts: [number, number][] = [[cx, cy]];
      for (let i = 0; i <= steps; i++) { const t = ang + sweep * i / steps; pts.push([cx + R * Math.cos(t), cy + R * Math.sin(t)]); }
      const rel = pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]);
      doc.lines(rel, cx, cy, [1, 1], 'F', true);
      ang += sweep;
    });
    const lx0 = M + 2 * R + 12, lw = W - M - lx0, step = Math.min(5, (2 * R + 2) / dist.length);
    dist.forEach((c, i) => {
      const ry = y + 4 + i * step;
      doc.setFillColor(...hexOrHsl(c.color)); doc.circle(lx0 + 1.5, ry - 1, 1.5, 'F');
      text(c.name, lx0 + 5, ry, 8.5, 'bold'); text(pc(c.pct), lx0 + lw - 34, ry, 8.5, 'normal', MUTED, { align: 'right' }); text(brl(c.value), lx0 + lw, ry, 8.5, 'normal', INK, { align: 'right' });
    });
    y += 2 * R + 6;
  }
  y = section('Inteligência financeira', y + 2);
  if (ins.ranking) {
    const r = ins.ranking;
    const lines: [string, string, string][] = [
      ['Faturamento', `${r.faturamento.best.label} (${brl(r.faturamento.best.receitas)})`, `${r.faturamento.worst.label} (${brl(r.faturamento.worst.receitas)})`],
      ['Lucro', `${r.lucro.best.label} (${brl(r.lucro.best.lucro)})`, `${r.lucro.worst.label} (${brl(r.lucro.worst.lucro)})`],
      ...(r.margem ? [['Margem', `${r.margem.best.label} (${pc(r.margem.best.margem)})`, `${r.margem.worst.label} (${pc(r.margem.worst.margem)})`] as [string, string, string]] : []),
    ];
    text('Ranking', M, y, 8, 'bold', MUTED); text('Melhor mês', M + 30, y, 8, 'bold', GREEN); text('Pior mês', M + 105, y, 8, 'bold', RED); y += 4.5;
    lines.forEach(([a, b, c]) => { text(a, M, y, 8.5); text(b, M + 30, y, 8.5); text(c, M + 105, y, 8.5); y += 4.5; });
  } else { y = para('Ranking de meses disponível a partir de 2 meses com movimentação.', M, y, CW, 8.5, 1, MUTED); }
  y += 2;
  text('Sazonalidade', M, y, 8.5, 'bold'); y = para(ins.seasonality, M, y + 4, CW, 8.5, 2) + 2;
  text('Pontos de atenção', M, y, 8.5, 'bold'); y += 4;
  if (!ins.attention.length) y = para('Nenhuma queda brusca, pico de despesa ou concentração de custo fixo identificada.', M, y, CW, 8.5, 1, MUTED);
  ins.attention.forEach(a => { y = para(`• ${a}`, M + 1, y, CW - 2, 8.5, 2); });
  y += 2;
  text('Projeção prática (média dos últimos meses com movimento)', M, y, 8.5, 'bold'); y += 4.5;
  if (!ins.projection.length) y = para('Sem histórico suficiente para projetar.', M, y, CW, 8.5, 1, MUTED);
  else if (ins.projectionBaseMonths === 1) y = para('Com apenas um mês de referência neste recorte, os meses seguintes repetem a base atual como estimativa inicial, até haver mais histórico acumulado.', M, y, CW, 7.8, 2, MUTED) + 1.5;
  ins.projection.forEach(p => { text(p.label, M, y, 8.5); text(`Receitas ${brl(p.receitas)}`, M + 30, y, 8.5, 'normal', GREEN); text(`Despesas ${brl(p.despesas)}`, M + 85, y, 8.5, 'normal', RED); text(`Lucro ${brl(p.lucro)}`, M + 140, y, 8.5, 'bold'); y += 4.5; });
  y += 3;
  y = section('Diagnóstico de Hábitos & Recomendações', y);
  const box = [
    `Contexto: músico profissional; período ${report.period.label}; ${k.showsRealizados} show(s); faturamento ${brl(k.faturamento)}; custos diretos ${brl(k.custosShows)}; despesas gerais e fixas ${brl(k.despesasGeraisFixas)}; lucro líquido ${brl(k.lucro)} (${pc(k.margemLiquidaPct)}); reserva ${pc(k.taxaReservaPct)}.`,
    ...ins.habits.map(h => `• ${h}`),
    'Pedido para análise: avalie hábitos de gasto, eficiência de margem por show e oportunidades de aumentar o ticket médio e a reserva mensal.',
  ];
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.3);
  const allLines = box.flatMap(b => doc.splitTextToSize(b, CW - 8) as string[]);
  const maxLines = Math.max(3, Math.floor((280 - y - 6) / 3.6));
  const shown = allLines.slice(0, maxLines);
  doc.setFillColor(247, 248, 251); doc.setDrawColor(225, 228, 235); doc.roundedRect(M, y - 1, CW, shown.length * 3.6 + 5, 2, 2, 'FD');
  color(INK); doc.text(shown, M + 4, y + 3.2, { lineHeightFactor: 1.2 });
  footer();

  // Página 3: resumo executivo da conta Pessoal (PF), separado da operação artística.
  const pf = report.personal;
  doc.addPage(); header(3); y = 33;
  text(artist, M, y, 15, 'bold'); y += 5.5;
  text(`Período analisado: ${report.period.label}`, M, y, 9, 'normal', MUTED); y += 7;
  y = section('Resumo executivo — Conta Pessoal (PF)', y);
  const personalSummary = pf.movementCount === 0
    ? 'Nenhuma movimentação pessoal registrada no período. As entradas vinculadas de Pró-labore e os gastos PF aparecerão aqui.'
    : `A conta Pessoal recebeu ${brl(pf.totalIncome)}, sendo ${brl(pf.proLabore)} via Pró-labore vinculado à Carreira. Após ${brl(pf.totalExpenses)} em despesas pessoais, o saldo do período é ${brl(pf.balance)}.`;
  doc.setFillColor(250, 247, 238); doc.setDrawColor(232, 220, 186); doc.roundedRect(M, y, CW, 25, 2, 2, 'FD');
  para(personalSummary, M + 4, y + 7, CW - 8, 9, 4); y += 31;
  y = section('Indicadores pessoais', y);
  const personalTiles: [string, string, RGB?][] = [
    ['Receitas pessoais', brl(pf.totalIncome), GREEN], ['Pró-labore recebido', brl(pf.proLabore), GOLD], ['Outras receitas PF', brl(pf.otherIncome), GREEN],
    ['Despesas pessoais', brl(pf.totalExpenses), RED], ['Saldo pessoal do período', brl(pf.balance), pf.balance >= 0 ? GREEN : RED], ['Movimentações PF', String(pf.movementCount)],
  ];
  const personalCols = 3, personalTileW = (CW - 2 * 3) / personalCols, personalTileH = 18;
  personalTiles.forEach(([label, value, c], i) => {
    const x = M + (i % personalCols) * (personalTileW + 3), ty = y + Math.floor(i / personalCols) * (personalTileH + 3);
    doc.setFillColor(255, 255, 255); doc.setDrawColor(225, 228, 235); doc.roundedRect(x, ty, personalTileW, personalTileH, 1.6, 1.6, 'FD');
    text(label, x + 3, ty + 5.5, 7, 'normal', MUTED);
    doc.setFont('helvetica', 'bold'); let size = 10; doc.setFontSize(size); while (doc.getTextWidth(value) > personalTileW - 6 && size > 7) { size -= 0.5; doc.setFontSize(size); }
    text(value, x + 3, ty + 13, size, 'bold', c ?? INK);
  });
  y += 2 * (personalTileH + 3) + 6;
  y = section('Despesas pessoais por categoria', y);
  if (!pf.distribution.length) {
    y = para('Nenhuma despesa pessoal registrada no período.', M, y + 2, CW, 8.5, 1, MUTED) + 4;
  } else {
    text('Categoria', M, y, 7.5, 'bold', MUTED); text('% das despesas', M + 105, y, 7.5, 'bold', MUTED); text('Valor', W - M, y, 7.5, 'bold', MUTED, { align: 'right' }); y += 5;
    pf.distribution.slice(0, 12).forEach(category => {
      doc.setFillColor(...hexOrHsl(category.color)); doc.circle(M + 1.5, y - 1.2, 1.5, 'F');
      text(category.name, M + 6, y, 8.5); text(pc(category.pct), M + 105, y, 8.5, 'normal', MUTED); text(brl(category.value), W - M, y, 8.5, 'normal', INK, { align: 'right' }); y += 5;
    });
    y += 4;
  }
  const integrityY = Math.min(248, Math.max(y + 4, 218));
  doc.setFillColor(247, 248, 251); doc.setDrawColor(225, 228, 235); doc.roundedRect(M, integrityY, CW, 28, 2, 2, 'FD');
  text('Integridade entre as contas', M + 4, integrityY + 7, 9, 'bold', GOLD);
  para('A entrada de Pró-labore aparece em PF sem ser somada novamente ao faturamento consolidado. Despesas pessoais não alteram margem de contribuição nem lucro líquido dos shows.', M + 4, integrityY + 13, CW - 8, 8.3, 3, MUTED);
  footer();
  return doc.output('blob');
}
