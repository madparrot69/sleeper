export function buildSmoothAreaSvg(
  series,
  gradId,
  glowId,
  height = 68,
  badgeText = null,
) {
  const w = 260;
  const padX = 8;
  const padY = 10;
  const maxVal = Math.max(10, ...series.map((d) => d.hours));
  const clampY = (val) => Math.max(padY, Math.min(height - padY, val));

  const pts = series.map((day, idx) => {
    const x = padX + (idx / (series.length - 1)) * (w - padX * 2);
    const y = height - padY - (day.hours / maxVal) * (height - padY * 2);
    return [x, y];
  });

  let lineD = `M ${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i === 0 ? i : i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = clampY(p1[1] + (p2[1] - p0[1]) / 6);
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = clampY(p2[1] - (p3[1] - p1[1]) / 6);
    lineD += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2[0]},${p2[1]}`;
  }

  const areaD = `${lineD} L ${pts[pts.length - 1][0]},${height} L ${pts[0][0]},${height} Z`;

  const gridLinesHtml = pts
    .map(
      ([x]) =>
        `<line x1="${x}" y1="0" x2="${x}" y2="${height}" stroke="rgba(201, 169, 242, 0.14)" stroke-width="1" vector-effect="non-scaling-stroke" />`,
    )
    .join("");

  const dotsHtml = pts
    .map(([x, y], i) => {
      const leftPct = (x / w) * 100;
      const topPct = (y / height) * 100;
      const isLast = i === pts.length - 1;
      return `<span class="chart-dot ${isLast ? "chart-dot--active" : ""}" style="left: ${leftPct}%; top: ${topPct}%;"></span>`;
    })
    .join("");

  const lastPt = pts[pts.length - 1];
  const badgeHtml = badgeText
    ? `<span class="chart-badge" style="left: ${(lastPt[0] / w) * 100}%; top: ${(lastPt[1] / height) * 100}%;">${badgeText}</span>`
    : "";

  return `
    <div class="chart-wrap" style="height: ${height}px;">
      <svg viewBox="0 0 ${w} ${height}" preserveAspectRatio="none">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#a855f7" stop-opacity="0.45" />
            <stop offset="100%" stop-color="#a855f7" stop-opacity="0" />
          </linearGradient>
        </defs>
        ${gridLinesHtml}
        <path d="${areaD}" fill="url(#${gradId})" />
        <path d="${lineD}" fill="none" stroke="#c9a9f2" stroke-width="2.5" stroke-linecap="round" vector-effect="non-scaling-stroke" />
      </svg>
      ${dotsHtml}
      ${badgeHtml}
    </div>
  `;
}
