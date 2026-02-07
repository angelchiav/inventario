import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';

type EvolutionRow = { month: string; sales_total: number; purchases_total: number };
type TopProduct = { sku: string; name: string; total_quantity: number };
type LowStock = { sku: string; name: string; current_stock: number; min_stock: number };

const formatMoney = (n: number) => `$${n.toLocaleString('es-CL')}`;

// Colores para PDF (RGB 0-255): encabezados y estilo profesional
const PDF_COLORS = {
  headerBg: [30, 64, 175] as [number, number, number],   // azul
  headerText: [255, 255, 255] as [number, number, number],
  rowAlt: [248, 250, 252] as [number, number, number],     // gris muy claro
  title: [15, 23, 42] as [number, number, number],         // slate-900
  text: [51, 65, 85] as [number, number, number],          // slate-700
  positive: [5, 150, 105] as [number, number, number],     // emerald
  negative: [220, 38, 38] as [number, number, number],    // red
};

function setColWidths(ws: XLSX.WorkSheet, widths: number[]) {
  ws['!cols'] = widths.map((w) => ({ wch: w }));
}

/** Aplica formato numérico a una celda (moneda, porcentaje, etc.). */
function setCellFormat(ws: XLSX.WorkSheet, row: number, col: number, formatCode: string) {
  const ref = XLSX.utils.encode_cell({ r: row, c: col });
  const cell = ws[ref];
  if (cell && (cell.t === 'n' || cell.t === undefined)) {
    cell.z = formatCode;
  }
}

/** Aplica formato a un rango de celdas (misma columna, filas startRow..endRow inclusive). */
function setColumnFormat(ws: XLSX.WorkSheet, col: number, startRow: number, endRow: number, formatCode: string) {
  for (let r = startRow; r <= endRow; r++) {
    setCellFormat(ws, r, col, formatCode);
  }
}

export function exportToExcel(params: {
  from: string;
  to: string;
  sales: number;
  purchases: number;
  expenses: number;
  evolution: EvolutionRow[];
  topProducts: TopProduct[];
  lowStock: LowStock[];
}) {
  const { from, to, sales, purchases, expenses, evolution, topProducts, lowStock } = params;
  const profit = sales - purchases - expenses;
  const generatedAt = new Date().toLocaleString('es-CL', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const wb = XLSX.utils.book_new();

  // —— Portada ——
  const portadaData = [
    ['INFORME DE INVENTARIO'],
    [],
    ['Período del reporte', `${from} al ${to}`],
    ['Fecha de generación', generatedAt],
    [],
    ['Contenido del documento'],
    ['Hoja', 'Descripción'],
    ['Resumen', 'Ventas, compras, gastos y utilidad del período con porcentajes'],
    ['Evolución mensual', 'Ventas y compras por mes con utilidad y totales'],
    ['Productos más vendidos', 'Ranking de productos por unidades vendidas'],
    ['Stock bajo', 'Productos bajo stock mínimo con déficit y estado'],
  ];
  const wsPortada = XLSX.utils.aoa_to_sheet(portadaData);
  setColWidths(wsPortada, [28, 55]);
  XLSX.utils.book_append_sheet(wb, wsPortada, 'Portada');

  // —— Resumen (con porcentajes y totales). Porcentajes en decimal (0,5 = 50%) para formato Excel. ——
  const pctVentas = sales > 0 ? sales / sales : 0;
  const pctCompras = sales > 0 ? purchases / sales : 0;
  const pctGastos = sales > 0 ? expenses / sales : 0;
  const pctUtilidad = sales > 0 ? profit / sales : 0;
  const margenNeto = sales > 0 ? profit / sales : 0;
  const resumenData = [
    ['RESUMEN FINANCIERO DEL PERÍODO'],
    [],
    ['Período', `${from} al ${to}`],
    ['Generado', generatedAt],
    [],
    ['Concepto', 'Monto ($)', '% de ventas'],
    ['Ventas', sales, pctVentas],
    ['Compras', purchases, pctCompras],
    ['Gastos', expenses, pctGastos],
    ['Utilidad', profit, pctUtilidad],
    [],
    ['Total ingresos (ventas)', sales],
    ['Total egresos (compras + gastos)', purchases + expenses],
    ['Margen neto (% sobre ventas)', margenNeto],
  ];
  const wsResumen = XLSX.utils.aoa_to_sheet(resumenData);
  setColWidths(wsResumen, [32, 18, 16]);
  setColumnFormat(wsResumen, 1, 6, 9, '"$"#,##0'); // Monto B7:B10
  setColumnFormat(wsResumen, 2, 6, 9, '0.0%');    // % ventas C7:C10
  setColumnFormat(wsResumen, 1, 12, 13, '"$"#,##0'); // Total ingresos/egresos B13:B14
  setCellFormat(wsResumen, 14, 1, '0.0%');        // Margen neto B15
  XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen');

  // —— Evolución mensual (totales y % en decimal para formato Excel) ——
  if (evolution.length > 0) {
    const totalVentasEvo = evolution.reduce((s, r) => s + r.sales_total, 0);
    const totalComprasEvo = evolution.reduce((s, r) => s + r.purchases_total, 0);
    const evoRows = evolution.map((r) => {
      const util = r.sales_total - r.purchases_total;
      const pctV = totalVentasEvo > 0 ? r.sales_total / totalVentasEvo : 0;
      const pctC = totalComprasEvo > 0 ? r.purchases_total / totalComprasEvo : 0;
      return [r.month, r.sales_total, r.purchases_total, util, pctV, pctC];
    });
    const totalUtil = totalVentasEvo - totalComprasEvo;
    const evoData = [
      ['EVOLUCIÓN MENSUAL'],
      [],
      ['Mes', 'Ventas ($)', 'Compras ($)', 'Utilidad ($)', '% Ventas', '% Compras'],
      ...evoRows,
      [],
      ['TOTALES', totalVentasEvo, totalComprasEvo, totalUtil, 1, 1],
    ];
    const wsEvo = XLSX.utils.aoa_to_sheet(evoData);
    setColWidths(wsEvo, [12, 16, 16, 16, 12, 12]);
    const evoDataStart = 5; // fila 6 (0-based 5) = primera fila de datos
    const evoDataEnd = evoDataStart + evolution.length - 1;
    const evoTotalRow = evoDataEnd + 2; // fila TOTALES
    setColumnFormat(wsEvo, 1, evoDataStart, evoTotalRow, '"$"#,##0'); // Ventas
    setColumnFormat(wsEvo, 2, evoDataStart, evoTotalRow, '"$"#,##0'); // Compras
    setColumnFormat(wsEvo, 3, evoDataStart, evoTotalRow, '"$"#,##0'); // Utilidad
    setColumnFormat(wsEvo, 4, evoDataStart, evoTotalRow, '0.0%');
    setColumnFormat(wsEvo, 5, evoDataStart, evoTotalRow, '0.0%');
    XLSX.utils.book_append_sheet(wb, wsEvo, 'Evolución mensual');
  }

  // —— Productos más vendidos (% en decimal para formato Excel) ——
  if (topProducts.length > 0) {
    const totalUnidades = topProducts.reduce((s, p) => s + p.total_quantity, 0);
    const topRows = topProducts.map((p, i) => {
      const pct = totalUnidades > 0 ? p.total_quantity / totalUnidades : 0;
      return [i + 1, p.sku, p.name, p.total_quantity, pct];
    });
    const topData = [
      ['PRODUCTOS MÁS VENDIDOS'],
      [],
      ['Período', `${from} al ${to}`],
      ['Total unidades vendidas (top)', totalUnidades],
      [],
      ['#', 'SKU', 'Producto', 'Unidades vendidas', '% del total'],
      ...topRows,
    ];
    const wsTop = XLSX.utils.aoa_to_sheet(topData);
    setColWidths(wsTop, [6, 14, 38, 18, 14]);
    setColumnFormat(wsTop, 3, 5, 5 + topProducts.length - 1, '#,##0'); // Unidades
    setColumnFormat(wsTop, 4, 5, 5 + topProducts.length - 1, '0.0%'); // % del total
    setCellFormat(wsTop, 3, 1, '#,##0'); // Total unidades
    XLSX.utils.book_append_sheet(wb, wsTop, 'Productos más vendidos');
  }

  // —— Stock bajo (cobertura en decimal para formato Excel) ——
  if (lowStock.length > 0) {
    const lowRows = lowStock.map((p) => {
      const deficit = Math.max(0, p.min_stock - p.current_stock);
      const ratio = p.min_stock > 0 ? p.current_stock / p.min_stock : 0;
      const estado = ratio === 0 ? 'Crítico' : ratio < 0.5 ? 'Crítico' : 'Alerta';
      return [p.sku, p.name, p.current_stock, p.min_stock, deficit, ratio, estado];
    });
    const lowData = [
      ['PRODUCTOS CON STOCK BAJO'],
      [],
      ['Fecha de reporte', new Date().toISOString().slice(0, 10)],
      ['Cantidad de productos en alerta', lowStock.length],
      [],
      ['SKU', 'Producto', 'Stock actual', 'Stock mínimo', 'Déficit', 'Cobertura %', 'Estado'],
      ...lowRows,
    ];
    const wsLow = XLSX.utils.aoa_to_sheet(lowData);
    setColWidths(wsLow, [14, 38, 14, 14, 10, 14, 10]);
    setColumnFormat(wsLow, 2, 6, 6 + lowStock.length - 1, '#,##0'); // Stock actual
    setColumnFormat(wsLow, 3, 6, 6 + lowStock.length - 1, '#,##0'); // Stock mínimo
    setColumnFormat(wsLow, 4, 6, 6 + lowStock.length - 1, '#,##0'); // Déficit
    setColumnFormat(wsLow, 5, 6, 6 + lowStock.length - 1, '0%');   // Cobertura %
    setCellFormat(wsLow, 3, 1, '#,##0'); // Cantidad en alerta
    XLSX.utils.book_append_sheet(wb, wsLow, 'Stock bajo');
  }

  const fileName = `reporte-inventario-${from}-${to}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

export async function exportToPdf(params: {
  from: string;
  to: string;
  sales: number;
  purchases: number;
  expenses: number;
  evolution: EvolutionRow[];
  topProducts: TopProduct[];
  lowStock: LowStock[];
  chartRefs?: Record<string, HTMLDivElement | null>;
}) {
  const { from, to, sales, purchases, expenses, evolution, topProducts, lowStock, chartRefs } =
    params;
  const profit = sales - purchases - expenses;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.getPageWidth();
  let y = 20;

  const headStyles = {
    fillColor: PDF_COLORS.headerBg,
    textColor: PDF_COLORS.headerText,
    fontStyle: 'bold',
    fontSize: 10,
  };

  doc.setTextColor(...PDF_COLORS.title);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Informe de inventario', 14, y);
  y += 8;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_COLORS.text);
  doc.text(`Período: ${from} a ${to}`, 14, y);
  y += 12;

  const resumenBody = [
    ['Ventas', formatMoney(sales)],
    ['Compras', formatMoney(purchases)],
    ['Gastos', formatMoney(expenses)],
    ['Utilidad', formatMoney(profit)],
  ];
  autoTable(doc, {
    startY: y,
    head: [['Concepto', 'Monto']],
    body: resumenBody,
    theme: 'grid',
    headStyles,
    bodyStyles: { textColor: PDF_COLORS.text },
    alternateRowStyles: { fillColor: PDF_COLORS.rowAlt },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 0 && data.row.index === 3) {
        (data.cell.styles as Record<string, unknown>).fontStyle = 'bold';
        (data.cell.styles as Record<string, unknown>).textColor = profit >= 0 ? PDF_COLORS.positive : PDF_COLORS.negative;
      }
      if (data.section === 'body' && data.column.index === 1 && data.row.index === 3) {
        (data.cell.styles as Record<string, unknown>).textColor = profit >= 0 ? PDF_COLORS.positive : PDF_COLORS.negative;
      }
    },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;

  if (evolution.length > 0) {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PDF_COLORS.title);
    doc.text('Evolución mensual', 14, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...PDF_COLORS.text);
    autoTable(doc, {
      startY: y,
      head: [['Mes', 'Ventas', 'Compras', 'Utilidad']],
      body: evolution.map((r) => [
        r.month,
        formatMoney(r.sales_total),
        formatMoney(r.purchases_total),
        formatMoney(r.sales_total - r.purchases_total),
      ]),
      theme: 'grid',
      headStyles,
      bodyStyles: { textColor: PDF_COLORS.text },
      alternateRowStyles: { fillColor: PDF_COLORS.rowAlt },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
  }

  if (y > 250) {
    doc.addPage();
    y = 20;
  }

  if (topProducts.length > 0) {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PDF_COLORS.title);
    doc.text('Productos más vendidos', 14, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...PDF_COLORS.text);
    autoTable(doc, {
      startY: y,
      head: [['#', 'SKU', 'Producto', 'Unidades']],
      body: topProducts.map((p, i) => [i + 1, p.sku, p.name, p.total_quantity]),
      theme: 'grid',
      headStyles,
      bodyStyles: { textColor: PDF_COLORS.text },
      alternateRowStyles: { fillColor: PDF_COLORS.rowAlt },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
  }

  if (y > 250) {
    doc.addPage();
    y = 20;
  }

  if (lowStock.length > 0) {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PDF_COLORS.title);
    doc.text('Productos con stock bajo', 14, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...PDF_COLORS.text);
    autoTable(doc, {
      startY: y,
      head: [['SKU', 'Producto', 'Stock actual', 'Stock mínimo']],
      body: lowStock.map((p) => [p.sku, p.name, String(p.current_stock), String(p.min_stock)]),
      theme: 'grid',
      headStyles,
      bodyStyles: { textColor: PDF_COLORS.text },
      alternateRowStyles: { fillColor: PDF_COLORS.rowAlt },
    });
  }

  // Gráficos: cada uno en una página a tamaño grande (aprovechar hoja A4)
  if (chartRefs) {
    const pageH = doc.getPageHeight();
    const margin = 14;
    const maxImgW = pageW - margin * 2;
    const maxImgH = pageH - margin * 2; // ~269mm en A4
    const minChartHeight = 180; // altura mínima para que el gráfico no se vea pequeño

    const names = ['resumen', 'distribucion', 'evolucion', 'topProducts', 'stockBajo'];
    for (const name of names) {
      const el = chartRefs[name];
      if (!el) continue;
      try {
        const canvas = await html2canvas(el, {
          scale: 3,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
        });
        const imgData = canvas.toDataURL('image/png');
        doc.addPage();
        const imgW = maxImgW;
        const proportionalH = (canvas.height * imgW) / canvas.width;
        const imgH = Math.max(minChartHeight, Math.min(proportionalH, maxImgH));
        doc.addImage(imgData, 'PNG', margin, margin, imgW, imgH);
      } catch {
        // skip chart if capture fails
      }
    }
  }

  doc.save(`reporte-inventario-${from}-${to}.pdf`);
}
