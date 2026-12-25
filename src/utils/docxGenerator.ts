import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  VerticalAlign,
  ShadingType,
  ImageRun,
} from "docx";
import { numberToWordsUk, formatCurrencyUk } from "./numberToWordsUk";

function parsePngDataUrl(
  dataUrl?: string
): { bytes: Uint8Array; width: number; height: number } | null {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  const match = dataUrl.match(/^data:image\/png;base64,(.+)$/);
  if (!match) return null;

  try {
    const base64 = match[1];
    let bytes: Uint8Array;
    if (typeof atob === "function") {
      const binary = atob(base64);
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
    } else if (typeof Buffer !== "undefined") {
      bytes = new Uint8Array(Buffer.from(base64, "base64"));
    } else {
      return null;
    }

    // Read PNG dimensions from IHDR chunk (bytes 16..23)
    let width = 300;
    let height = 100;
    if (bytes.length >= 24) {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const w = view.getUint32(16, false);
      const h = view.getUint32(20, false);
      if (w > 0 && h > 0) {
        width = w;
        height = h;
      }
    }

    return { bytes, width, height };
  } catch {
    return null;
  }
}

function buildSignatureParagraph(
  doc: any,
  maxWidth: number,
  maxHeight: number
): Paragraph {
  const sig =
    doc?.includeSignature !== false ? parsePngDataUrl(doc?.fopSnapshot?.signatureDataUrl) : null;

  if (!sig) {
    return new Paragraph({ children: [run("(підпис)", { size: 14, color: C.slate500 })] });
  }

  const ratio = Math.min(maxWidth / sig.width, maxHeight / sig.height, 1);
  const drawW = Math.max(24, Math.round(sig.width * ratio));
  const drawH = Math.max(12, Math.round(sig.height * ratio));

  return new Paragraph({
    spacing: { before: 0, after: 0 },
    children: [
      new ImageRun({
        data: sig.bytes,
        type: "png",
        transformation: { width: drawW, height: drawH },
      }),
    ],
  });
}

function formatUkDateLong(dateStr: string): string {
  const months = [
    "січня", "лютого", "березня", "квітня", "травня", "червня",
    "липня", "серпня", "вересня", "жовтня", "листопада", "грудня",
  ];
  const parts = String(dateStr || "").split(".");
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const monthIdx = parseInt(parts[1], 10) - 1;
    const year = parts[2];
    if (monthIdx >= 0 && monthIdx < 12) {
      return `«${day}» ${months[monthIdx]} ${year} р.`;
    }
  }
  return dateStr || "";
}

const PAGE_WIDTH = 9638; // Total usable width in DXA (11906 - 2 * 1134)

const C = {
  slate900: "0F172A",
  slate800: "1E293B",
  slate700: "334155",
  slate600: "475569",
  slate500: "64748B",
  slate300: "CBD5E1",
  slate200: "E2E8F0",
  slate100: "F1F5F9",
  slate50: "F8FAFC",
};

const esc = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();
const FONT = "Arial";

const borderSolid800 = { style: BorderStyle.SINGLE, size: 6, color: C.slate800 };
const borderSolid200 = { style: BorderStyle.SINGLE, size: 4, color: C.slate200 };
const borderNone = { style: BorderStyle.NONE, size: 0, color: "auto" };

const tableBordersAll800 = {
  top: borderSolid800,
  bottom: borderSolid800,
  left: borderSolid800,
  right: borderSolid800,
  insideHorizontal: borderSolid800,
  insideVertical: borderSolid800,
};

const bordersNone = {
  top: borderNone,
  bottom: borderNone,
  left: borderNone,
  right: borderNone,
  insideHorizontal: borderNone,
  insideVertical: borderNone,
};

function run(text: string, opts: any = {}) {
  return new TextRun({
    text,
    font: FONT,
    size: opts.size || 18,
    color: opts.color || C.slate900,
    ...opts,
  });
}

// 1. Bank details table for Invoice
function bankDetailsTable(fop: any) {
  const colWidth = 4819; // 9638 / 2
  const cellMargins = { top: 80, bottom: 80, left: 120, right: 120 };

  return new Table({
    width: { size: PAGE_WIDTH, type: WidthType.DXA },
    columnWidths: [colWidth, colWidth],
    borders: tableBordersAll800,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: colWidth, type: WidthType.DXA },
            margins: cellMargins,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                spacing: { after: 20 },
                children: [run("ОТРИМУВАЧ:", { bold: true, size: 14, color: C.slate500 })],
              }),
              new Paragraph({
                spacing: { after: 20 },
                children: [run(esc(fop.fullName), { bold: true, size: 19, color: C.slate900 })],
              }),
              new Paragraph({
                children: [
                  run("РНОКПП (ІПН): ", { size: 17, color: C.slate700 }),
                  run(esc(fop.taxId), { size: 17, color: C.slate900 }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: colWidth, type: WidthType.DXA },
            margins: cellMargins,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                spacing: { after: 20 },
                children: [run("БАНК ОТРИМУВАЧА:", { bold: true, size: 14, color: C.slate500 })],
              }),
              new Paragraph({
                children: [run(esc(fop.bankName), { bold: true, size: 19, color: C.slate900 })],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({
            width: { size: colWidth, type: WidthType.DXA },
            margins: cellMargins,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                spacing: { after: 20 },
                children: [run("РАХУНОК (IBAN):", { bold: true, size: 14, color: C.slate500 })],
              }),
              new Paragraph({
                children: [run(esc(fop.iban), { bold: true, size: 19, color: C.slate900 })],
              }),
            ],
          }),
          new TableCell({
            width: { size: colWidth, type: WidthType.DXA },
            margins: cellMargins,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                spacing: { after: 20 },
                children: [run("КОНТАКТИ ОТРИМУВАЧА:", { bold: true, size: 14, color: C.slate500 })],
              }),
              new Paragraph({
                children: [
                  run(
                    [fop.phone, fop.email].filter(Boolean).map(esc).join(" | "),
                    { size: 17, color: C.slate900 }
                  ),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

// 2. Header / Title Block
function headerBlock(isInvoice: boolean, docNumber: string, formattedDate: string) {
  const titleText = isInvoice
    ? `РАХУНОК НА ОПЛАТУ № ${esc(docNumber)}`
    : `АКТ НАДАНИХ ПОСЛУГ № ${esc(docNumber)}`;

  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: isInvoice ? 180 : 60, after: 30 },
      children: [run(titleText.toUpperCase(), { bold: true, size: 26, color: C.slate900 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 20, after: 180 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 12, color: C.slate900, space: 6 },
      },
      children: [run(`від ${formattedDate}`, { size: 18, color: C.slate700 })],
    }),
  ];
}

// 3. Requisites Block
function reqBlock(isInvoice: boolean, fop: any, buyer: any, notes?: string) {
  const col1Width = 2000;
  const col2Width = 7638;

  const rowBorder = {
    top: borderNone,
    bottom: borderSolid200,
    left: borderNone,
    right: borderNone,
  };
  const cellMargins = { top: 60, bottom: 60, left: 0, right: 0 };

  const rows: TableRow[] = [
    // FOP
    new TableRow({
      children: [
        new TableCell({
          width: { size: col1Width, type: WidthType.DXA },
          borders: rowBorder,
          margins: cellMargins,
          verticalAlign: VerticalAlign.TOP,
          children: [
            new Paragraph({
              children: [
                run(isInvoice ? "Постачальник:" : "Виконавець:", {
                  bold: true,
                  size: 17,
                  color: C.slate700,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: col2Width, type: WidthType.DXA },
          borders: rowBorder,
          margins: cellMargins,
          verticalAlign: VerticalAlign.TOP,
          children: [
            new Paragraph({
              spacing: { after: 20 },
              children: [
                run(esc(fop.fullName), { bold: true, size: 17, color: C.slate900 }),
                run(
                  `, ІПН: ${esc(fop.taxId)}, IBAN: ${esc(fop.iban)}, в ${esc(fop.bankName)}.`,
                  { size: 17, color: C.slate900 }
                ),
              ],
            }),
            ...(fop.address
              ? [
                  new Paragraph({
                    spacing: { after: 20 },
                    children: [run(`Адреса: ${esc(fop.address)}`, { size: 17, color: C.slate900 })],
                  }),
                ]
              : []),
            new Paragraph({
              children: [
                run(`Тел: ${esc(fop.phone)}, Email: ${esc(fop.email)}`, {
                  size: 17,
                  color: C.slate900,
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    // Buyer
    new TableRow({
      children: [
        new TableCell({
          width: { size: col1Width, type: WidthType.DXA },
          borders: rowBorder,
          margins: cellMargins,
          verticalAlign: VerticalAlign.TOP,
          children: [
            new Paragraph({
              children: [
                run(isInvoice ? "Покупець:" : "Замовник:", {
                  bold: true,
                  size: 17,
                  color: C.slate700,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: col2Width, type: WidthType.DXA },
          borders: rowBorder,
          margins: cellMargins,
          verticalAlign: VerticalAlign.TOP,
          children: [
            new Paragraph({
              spacing: { after: buyer.address || buyer.contactPerson ? 20 : 0 },
              children: [
                run(esc(buyer.shortName || buyer.name), { bold: true, size: 17, color: C.slate900 }),
                run(`, ЄДРПОУ: ${esc(buyer.edrpou)}`, { size: 17, color: C.slate900 }),
                ...(buyer.ipn
                  ? [run(`, ІПН: ${esc(buyer.ipn)}`, { size: 17, color: C.slate900 })]
                  : []),
              ],
            }),
            ...(buyer.address
              ? [
                  new Paragraph({
                    spacing: { after: buyer.contactPerson ? 20 : 0 },
                    children: [
                      run(`Адреса: ${esc(buyer.address)}`, { size: 17, color: C.slate900 }),
                    ],
                  }),
                ]
              : []),
            ...(buyer.contactPerson
              ? [
                  new Paragraph({
                    children: [
                      run(`Контактна особа: ${esc(buyer.contactPerson)}`, {
                        size: 17,
                        color: C.slate900,
                      }),
                    ],
                  }),
                ]
              : []),
          ],
        }),
      ],
    }),
  ];

  if (isInvoice && notes) {
    rows.push(
      new TableRow({
        children: [
          new TableCell({
            width: { size: col1Width, type: WidthType.DXA },
            borders: rowBorder,
            margins: cellMargins,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                children: [run("Примітка:", { bold: true, size: 17, color: C.slate700 })],
              }),
            ],
          }),
          new TableCell({
            width: { size: col2Width, type: WidthType.DXA },
            borders: rowBorder,
            margins: cellMargins,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                children: [run(esc(notes), { italics: true, size: 17, color: C.slate800 })],
              }),
            ],
          }),
        ],
      })
    );
  }

  return new Table({
    width: { size: PAGE_WIDTH, type: WidthType.DXA },
    columnWidths: [col1Width, col2Width],
    borders: bordersNone,
    rows,
  });
}

// 4. Items Table
function itemsTable(doc: any) {
  const colWidths = [500, 4838, 800, 800, 1350, 1350]; // Total = 9638
  const cellMargins = { top: 60, bottom: 60, left: 80, right: 80 };

  const isAct = doc?.type === "ACT";
  const headerShading = isAct ? undefined : { type: ShadingType.CLEAR, color: "auto", fill: C.slate100 };

  const header = new TableRow({
    children: [
      new TableCell({
        width: { size: colWidths[0], type: WidthType.DXA },
        borders: tableBordersAll800,
        margins: cellMargins,
        ...(headerShading ? { shading: headerShading } : {}),
        verticalAlign: VerticalAlign.CENTER,
        children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run("№", { bold: true, size: 17 })] })],
      }),
      new TableCell({
        width: { size: colWidths[1], type: WidthType.DXA },
        borders: tableBordersAll800,
        margins: cellMargins,
        ...(headerShading ? { shading: headerShading } : {}),
        verticalAlign: VerticalAlign.CENTER,
        children: [new Paragraph({ alignment: AlignmentType.LEFT, children: [run("Найменування робіт / послуг", { bold: true, size: 17 })] })],
      }),
      new TableCell({
        width: { size: colWidths[2], type: WidthType.DXA },
        borders: tableBordersAll800,
        margins: cellMargins,
        ...(headerShading ? { shading: headerShading } : {}),
        verticalAlign: VerticalAlign.CENTER,
        children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run("К-сть", { bold: true, size: 17 })] })],
      }),
      new TableCell({
        width: { size: colWidths[3], type: WidthType.DXA },
        borders: tableBordersAll800,
        margins: cellMargins,
        ...(headerShading ? { shading: headerShading } : {}),
        verticalAlign: VerticalAlign.CENTER,
        children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run("Од.", { bold: true, size: 17 })] })],
      }),
      new TableCell({
        width: { size: colWidths[4], type: WidthType.DXA },
        borders: tableBordersAll800,
        margins: cellMargins,
        ...(headerShading ? { shading: headerShading } : {}),
        verticalAlign: VerticalAlign.CENTER,
        children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run("Ціна, грн", { bold: true, size: 17 })] })],
      }),
      new TableCell({
        width: { size: colWidths[5], type: WidthType.DXA },
        borders: tableBordersAll800,
        margins: cellMargins,
        ...(headerShading ? { shading: headerShading } : {}),
        verticalAlign: VerticalAlign.CENTER,
        children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run("Сума, грн", { bold: true, size: 17 })] })],
      }),
    ],
  });

  const rows = (doc.items || []).map(
    (item: any, idx: number) =>
      new TableRow({
        children: [
          new TableCell({
            width: { size: colWidths[0], type: WidthType.DXA },
            borders: tableBordersAll800,
            margins: cellMargins,
            verticalAlign: VerticalAlign.TOP,
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run(String(idx + 1), { size: 17, color: C.slate700 })] })],
          }),
          new TableCell({
            width: { size: colWidths[1], type: WidthType.DXA },
            borders: tableBordersAll800,
            margins: cellMargins,
            verticalAlign: VerticalAlign.TOP,
            children: [new Paragraph({ alignment: AlignmentType.LEFT, children: [run(esc(item.description), { size: 17, color: C.slate900 })] })],
          }),
          new TableCell({
            width: { size: colWidths[2], type: WidthType.DXA },
            borders: tableBordersAll800,
            margins: cellMargins,
            verticalAlign: VerticalAlign.TOP,
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run(esc(item.quantity), { size: 17, color: C.slate800 })] })],
          }),
          new TableCell({
            width: { size: colWidths[3], type: WidthType.DXA },
            borders: tableBordersAll800,
            margins: cellMargins,
            verticalAlign: VerticalAlign.TOP,
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run(esc(item.unit || "послуга"), { size: 17, color: C.slate800 })] })],
          }),
          new TableCell({
            width: { size: colWidths[4], type: WidthType.DXA },
            borders: tableBordersAll800,
            margins: cellMargins,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [run(formatCurrencyUk(item.price).replace(" грн", ""), { size: 17, color: C.slate900 })],
              }),
            ],
          }),
          new TableCell({
            width: { size: colWidths[5], type: WidthType.DXA },
            borders: tableBordersAll800,
            margins: cellMargins,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [run(formatCurrencyUk(item.amount).replace(" грн", ""), { bold: true, size: 17, color: C.slate900 })],
              }),
            ],
          }),
        ],
      })
  );

  return new Table({
    width: { size: PAGE_WIDTH, type: WidthType.DXA },
    columnWidths: colWidths,
    borders: tableBordersAll800,
    rows: [header, ...rows],
  });
}

// 5. Totals Block (Right Aligned Table)
function totalsTable(totalAmount: number) {
  const col1Width = 2400;
  const col2Width = 2200;
  const totalTableWidth = col1Width + col2Width;

  const bottomBorder300 = {
    top: borderNone,
    bottom: { style: BorderStyle.SINGLE, size: 6, color: C.slate300 },
    left: borderNone,
    right: borderNone,
  };
  const cellMargins = { top: 40, bottom: 40, left: 60, right: 60 };

  return new Table({
    alignment: AlignmentType.RIGHT,
    width: { size: totalTableWidth, type: WidthType.DXA },
    columnWidths: [col1Width, col2Width],
    borders: bordersNone,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: col1Width, type: WidthType.DXA },
            borders: bottomBorder300,
            margins: cellMargins,
            children: [
              new Paragraph({
                children: [run("Всього до сплати:", { bold: true, size: 19, color: C.slate900 })],
              }),
            ],
          }),
          new TableCell({
            width: { size: col2Width, type: WidthType.DXA },
            borders: bottomBorder300,
            margins: cellMargins,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [run(formatCurrencyUk(totalAmount), { bold: true, size: 21, color: C.slate900 })],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({
            width: { size: col1Width, type: WidthType.DXA },
            borders: bordersNone,
            margins: cellMargins,
            children: [
              new Paragraph({
                children: [run("Без ПДВ", { size: 17, color: C.slate600 })],
              }),
            ],
          }),
          new TableCell({
            width: { size: col2Width, type: WidthType.DXA },
            borders: bordersNone,
            margins: cellMargins,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [run("0,00 грн", { size: 17, color: C.slate600 })],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

// 6. Sum in words container (clean plain text, no fill or border)
function sumInWordsBox(totalInWords: string, _isInvoice = true) {
  return new Paragraph({
    spacing: { before: 80, after: 120 },
    children: [
      run("Сума прописом: ", { bold: true, size: 17, color: C.slate700 }),
      run(totalInWords, { italics: true, size: 17, color: C.slate900 }),
    ],
  });
}

// 7. Act mandatory clause (plain clean text, no grey fill or left bar)
function actClauseBox(actText?: string) {
  return new Paragraph({
    spacing: { before: 120, after: 160 },
    children: [
      run(
        esc(
          actText ||
            "Послуги надані в повному обсязі та в установлені строки. Замовник претензій щодо обсягу, якості та строків надання послуг не має."
        ),
        { size: 17, color: C.slate800, bold: true }
      ),
    ],
  });
}

// 8. Signatures Block
function signatureBlock(isInvoice: boolean, fop: any, buyer: any, doc?: any) {
  const divider = new Paragraph({
    spacing: { before: 200, after: 120 },
    border: {
      top: { style: BorderStyle.SINGLE, size: 6, color: C.slate300 },
    },
    children: [],
  });

  const sigLineBorder = {
    bottom: borderSolid800,
    top: borderNone,
    left: borderNone,
    right: borderNone,
  };

  if (isInvoice) {
    const tableWidth = 5200;
    const col1 = 2400;
    const col2 = 2800;

    const table = new Table({
      width: { size: tableWidth, type: WidthType.DXA },
      columnWidths: [tableWidth],
      borders: bordersNone,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: tableWidth, type: WidthType.DXA },
              borders: bordersNone,
              children: [
                new Paragraph({
                  spacing: { after: 220 },
                  children: [run("ВИПИСАВ(ЛА):", { bold: true, size: 17, color: C.slate900 })],
                }),
              ],
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              width: { size: tableWidth, type: WidthType.DXA },
              borders: bordersNone,
              children: [
                new Table({
                  width: { size: tableWidth, type: WidthType.DXA },
                  columnWidths: [col1, col2],
                  borders: bordersNone,
                  rows: [
                    new TableRow({
                      children: [
                        new TableCell({
                          width: { size: col1, type: WidthType.DXA },
                          borders: sigLineBorder,
                          margins: { bottom: 30, top: 0, left: 0, right: 0 },
                          verticalAlign: VerticalAlign.BOTTOM,
                          children: [buildSignatureParagraph(doc, 200, 82)],
                        }),
                        new TableCell({
                          width: { size: col2, type: WidthType.DXA },
                          borders: sigLineBorder,
                          margins: { bottom: 30, top: 0, left: 0, right: 0 },
                          children: [
                            new Paragraph({
                              alignment: AlignmentType.RIGHT,
                              children: [run(esc(fop.fullName), { size: 17, color: C.slate900 })],
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                new Paragraph({
                  spacing: { before: 30 },
                  children: [run("М.П. (за наявності)", { size: 14, color: C.slate500 })],
                }),
              ],
            }),
          ],
        }),
      ],
    });
    return [divider, table];
  }

  // Act Signatures: 2 columns
  const colWidth = 4400;
  const gapWidth = 838; // 4400 + 838 + 4400 = 9638
  const subCol1 = 1850;
  const subCol2 = 2550;

  const actSignaturesTable = new Table({
    width: { size: PAGE_WIDTH, type: WidthType.DXA },
    columnWidths: [colWidth, gapWidth, colWidth],
    borders: bordersNone,
    rows: [
      new TableRow({
        children: [
          // Left: Executor (FOP)
          new TableCell({
            width: { size: colWidth, type: WidthType.DXA },
            borders: bordersNone,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                spacing: { after: 220 },
                children: [run("ВИКОНАВЕЦЬ:", { bold: true, size: 17, color: C.slate900 })],
              }),
              new Table({
                width: { size: colWidth, type: WidthType.DXA },
                columnWidths: [subCol1, subCol2],
                borders: bordersNone,
                rows: [
                  new TableRow({
                    children: [
                      new TableCell({
                        width: { size: subCol1, type: WidthType.DXA },
                        borders: sigLineBorder,
                        margins: { bottom: 30, top: 0, left: 0, right: 0 },
                        verticalAlign: VerticalAlign.BOTTOM,
                        children: [buildSignatureParagraph(doc, 155, 64)],
                      }),
                      new TableCell({
                        width: { size: subCol2, type: WidthType.DXA },
                        borders: sigLineBorder,
                        margins: { bottom: 30, top: 0, left: 0, right: 0 },
                        children: [
                          new Paragraph({
                            alignment: AlignmentType.RIGHT,
                            children: [run(esc(fop.fullName), { size: 17, color: C.slate900 })],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              new Paragraph({
                spacing: { before: 30 },
                children: [run("М.П. (за наявності)", { size: 14, color: C.slate500 })],
              }),
            ],
          }),
          // Spacer column
          new TableCell({
            width: { size: gapWidth, type: WidthType.DXA },
            borders: bordersNone,
            children: [new Paragraph({ children: [] })],
          }),
          // Right: Customer (Buyer)
          new TableCell({
            width: { size: colWidth, type: WidthType.DXA },
            borders: bordersNone,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                spacing: { after: 220 },
                children: [run("ЗАМОВНИК:", { bold: true, size: 17, color: C.slate900 })],
              }),
              new Table({
                width: { size: colWidth, type: WidthType.DXA },
                columnWidths: [subCol1, subCol2],
                borders: bordersNone,
                rows: [
                  new TableRow({
                    children: [
                      new TableCell({
                        width: { size: subCol1, type: WidthType.DXA },
                        borders: sigLineBorder,
                        margins: { bottom: 30, top: 0, left: 0, right: 0 },
                        children: [new Paragraph({ children: [run("(підпис)", { size: 14, color: C.slate500 })] })],
                      }),
                      new TableCell({
                        width: { size: subCol2, type: WidthType.DXA },
                        borders: sigLineBorder,
                        margins: { bottom: 30, top: 0, left: 0, right: 0 },
                        children: [
                          new Paragraph({
                            alignment: AlignmentType.RIGHT,
                            children: [run(esc(buyer.contactPerson || buyer.name), { size: 17, color: C.slate900 })],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              new Paragraph({
                spacing: { before: 30 },
                children: [run("М.П. (за наявності)", { size: 14, color: C.slate500 })],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  return [divider, actSignaturesTable];
}

export function buildDocumentDocx(doc: any): Document {
  const isInvoice = doc.type === "INVOICE";
  const fop = doc.fopSnapshot || {};
  const buyer = doc.counterpartySnapshot || {};
  const formattedDate = formatUkDateLong(doc.date);
  const totalInWords = numberToWordsUk(Number(doc.totalAmount) || 0);

function extractCityUk(address?: string): string {
  if (!address) return "м. Київ";
  const match = String(address).match(/(?:м\.|місто)\s*([^,;]+)/i);
  if (match?.[1]) return `м. ${match[1].trim()}`;
  return "м. Київ";
}

function formatFopShortUk(fullName: string): string {
  const cleaned = String(fullName || "").replace(/^ФОП\s+/i, "").trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 3) return `${parts[0]} ${parts[1][0]}. ${parts[2][0]}.`;
  if (parts.length === 2) return `${parts[0]} ${parts[1][0]}.`;
  return cleaned || fullName;
}

function buildClassicActChildren(doc: any, fop: any, buyer: any, formattedDate: string, totalInWords: string): any[] {
  const city = extractCityUk(fop.address);
  const fopShort = formatFopShortUk(fop.fullName);
  const buyerDisplay = esc(buyer.name || buyer.shortName || "");
  const actText = esc(
    doc.actText ||
      "Послуги надані в повному обсязі та в установлені строки. Замовник претензій щодо обсягу, якості та строків надання послуг не має."
  );

  const out: any[] = [];

  // 1. Centered title
  out.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 40 },
      children: [run(`АКТ № ${esc(doc.number)}`, { bold: true, size: 32, color: C.slate900 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 200 },
      children: [run("приймання-передачі наданих послуг (виконаних робіт)", { size: 20, color: C.slate800 })],
    })
  );

  // 2. City & date row with bottom line
  out.push(
    new Table({
      width: { size: PAGE_WIDTH, type: WidthType.DXA },
      columnWidths: [4819, 4819],
      borders: bordersNone,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 4819, type: WidthType.DXA },
              borders: { top: borderNone, left: borderNone, right: borderNone, bottom: borderSolid800 },
              margins: { top: 0, bottom: 70, left: 0, right: 0 },
              children: [new Paragraph({ children: [run(city, { size: 19, color: C.slate900 })] })],
            }),
            new TableCell({
              width: { size: 4819, type: WidthType.DXA },
              borders: { top: borderNone, left: borderNone, right: borderNone, bottom: borderSolid800 },
              margins: { top: 0, bottom: 70, left: 0, right: 0 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [run(formattedDate, { size: 19, color: C.slate900 })],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  // 3. Preamble
  out.push(
    new Paragraph({
      alignment: AlignmentType.BOTH,
      spacing: { before: 200, after: 200 },
      children: [
        run("Ми, що нижче підписалися: Виконавець — ", { size: 18 }),
        run(esc(fop.fullName), { size: 18, bold: true }),
        run(` (РНОКПП ${esc(fop.taxId)}), з однієї сторони, та Замовник — `, { size: 18 }),
        run(buyerDisplay, { size: 18, bold: true }),
        run(buyer.edrpou ? ` (ЄДРПОУ ${esc(buyer.edrpou)})` : "", { size: 18 }),
        run(", з іншої сторони, склали цей Акт про те, що Виконавець надав, а Замовник прийняв такі послуги (роботи):", { size: 18 }),
      ],
    })
  );

  // 4. Clean bordered items table (no shading) with inline total row
  const colWidths = [500, 4738, 900, 800, 1350, 1350];
  const cellMargins = { top: 38, bottom: 38, left: 65, right: 65 };

  const headerRow = new TableRow({
    children: [
      { text: "№", align: AlignmentType.CENTER, w: colWidths[0] },
      { text: "Найменування робіт / послуг", align: AlignmentType.LEFT, w: colWidths[1] },
      { text: "Од.", align: AlignmentType.CENTER, w: colWidths[2] },
      { text: "К-сть", align: AlignmentType.CENTER, w: colWidths[3] },
      { text: "Ціна, грн", align: AlignmentType.RIGHT, w: colWidths[4] },
      { text: "Сума, грн", align: AlignmentType.RIGHT, w: colWidths[5] },
    ].map(
      (col) =>
        new TableCell({
          width: { size: col.w, type: WidthType.DXA },
          borders: tableBordersAll800,
          margins: cellMargins,
          verticalAlign: VerticalAlign.CENTER,
          children: [new Paragraph({ alignment: col.align, children: [run(col.text, { bold: true, size: 17 })] })],
        })
    ),
  });

  const itemRows = (doc.items || []).map(
    (item: any, idx: number) =>
      new TableRow({
        children: [
          new TableCell({
            width: { size: colWidths[0], type: WidthType.DXA },
            borders: tableBordersAll800,
            margins: cellMargins,
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run(String(idx + 1), { size: 17 })] })],
          }),
          new TableCell({
            width: { size: colWidths[1], type: WidthType.DXA },
            borders: tableBordersAll800,
            margins: cellMargins,
            children: [new Paragraph({ children: [run(esc(item.description), { size: 17 })] })],
          }),
          new TableCell({
            width: { size: colWidths[2], type: WidthType.DXA },
            borders: tableBordersAll800,
            margins: cellMargins,
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run(esc(item.unit), { size: 17 })] })],
          }),
          new TableCell({
            width: { size: colWidths[3], type: WidthType.DXA },
            borders: tableBordersAll800,
            margins: cellMargins,
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run(String(item.quantity), { size: 17 })] })],
          }),
          new TableCell({
            width: { size: colWidths[4], type: WidthType.DXA },
            borders: tableBordersAll800,
            margins: cellMargins,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [run(formatCurrencyUk(item.price).replace(" грн", ""), { size: 17 })],
              }),
            ],
          }),
          new TableCell({
            width: { size: colWidths[5], type: WidthType.DXA },
            borders: tableBordersAll800,
            margins: cellMargins,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [run(formatCurrencyUk(item.amount).replace(" грн", ""), { size: 17 })],
              }),
            ],
          }),
        ],
      })
  );

  const totalRow = new TableRow({
    children: [
      new TableCell({
        width: { size: colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4], type: WidthType.DXA },
        columnSpan: 5,
        borders: tableBordersAll800,
        margins: cellMargins,
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [run("Всього (без ПДВ):", { bold: true, size: 17 })],
          }),
        ],
      }),
      new TableCell({
        width: { size: colWidths[5], type: WidthType.DXA },
        borders: tableBordersAll800,
        margins: cellMargins,
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [run(formatCurrencyUk(doc.totalAmount).replace(" грн", ""), { bold: true, size: 17 })],
          }),
        ],
      }),
    ],
  });

  out.push(
    new Table({
      width: { size: PAGE_WIDTH, type: WidthType.DXA },
      columnWidths: colWidths,
      borders: tableBordersAll800,
      rows: [headerRow, ...itemRows, totalRow],
    })
  );

  // 5. Sum in words & act clauses (plain text)
  out.push(
    new Paragraph({
      spacing: { before: 200, after: 120 },
      children: [
        run("Загальна вартість наданих послуг (виконаних робіт) становить: ", { size: 18 }),
        run(totalInWords, { size: 18, bold: true, italics: true }),
        run(" (без ПДВ).", { size: 18 }),
      ],
    }),
    new Paragraph({
      spacing: { before: 0, after: 100 },
      children: [run(actText, { size: 18 })],
    }),
    new Paragraph({
      spacing: { before: 0, after: 280 },
      children: [
        run(
          "Цей Акт складено у двох примірниках, що мають однакову юридичну силу — по одному для кожної зі Сторін.",
          { size: 18 }
        ),
      ],
    })
  );

  // 6. Requisites & signatures (2 columns)
  out.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 200 },
      children: [run("РЕКВІЗИТИ ТА ПІДПИСИ СТОРІН", { bold: true, size: 18, color: C.slate900 })],
    })
  );

  const colW = 4450;
  const gapW = 738;
  const sigLine = { bottom: borderSolid800, top: borderNone, left: borderNone, right: borderNone };

  const execLines: Paragraph[] = [
    new Paragraph({ spacing: { after: 60 }, children: [run("ВИКОНАВЕЦЬ:", { bold: true, size: 17 })] }),
    new Paragraph({ spacing: { after: 30 }, children: [run(esc(fop.fullName), { bold: true, size: 17 })] }),
    new Paragraph({ spacing: { after: 30 }, children: [run(`РНОКПП (ІПН): ${esc(fop.taxId)}`, { size: 16 })] }),
    new Paragraph({ spacing: { after: 30 }, children: [run(`IBAN: ${esc(fop.iban)}`, { size: 16 })] }),
    new Paragraph({ spacing: { after: 30 }, children: [run(esc(fop.bankName), { size: 16 })] }),
  ];
  if (fop.address) execLines.push(new Paragraph({ spacing: { after: 30 }, children: [run(`Адреса: ${esc(fop.address)}`, { size: 16 })] }));
  if (fop.phone) execLines.push(new Paragraph({ spacing: { after: 30 }, children: [run(`Тел.: ${esc(fop.phone)}`, { size: 16 })] }));
  if (fop.email) execLines.push(new Paragraph({ spacing: { after: 30 }, children: [run(`Email: ${esc(fop.email)}`, { size: 16 })] }));

  const custLines: Paragraph[] = [
    new Paragraph({ spacing: { after: 60 }, children: [run("ЗАМОВНИК:", { bold: true, size: 17 })] }),
    new Paragraph({ spacing: { after: 30 }, children: [run(buyerDisplay, { bold: true, size: 17 })] }),
  ];
  if (buyer.edrpou) {
    custLines.push(
      new Paragraph({
        spacing: { after: 30 },
        children: [run(`ЄДРПОУ: ${esc(buyer.edrpou)}${buyer.ipn ? `, ІПН: ${esc(buyer.ipn)}` : ""}`, { size: 16 })],
      })
    );
  }
  if (buyer.address) custLines.push(new Paragraph({ spacing: { after: 30 }, children: [run(`Адреса: ${esc(buyer.address)}`, { size: 16 })] }));
  if (buyer.contactPerson) custLines.push(new Paragraph({ spacing: { after: 30 }, children: [run(`Контактна особа: ${esc(buyer.contactPerson)}`, { size: 16 })] }));
  if (buyer.phone) custLines.push(new Paragraph({ spacing: { after: 30 }, children: [run(`Тел.: ${esc(buyer.phone)}`, { size: 16 })] }));
  if (buyer.email) custLines.push(new Paragraph({ spacing: { after: 30 }, children: [run(`Email: ${esc(buyer.email)}`, { size: 16 })] }));

  out.push(
    new Table({
      width: { size: PAGE_WIDTH, type: WidthType.DXA },
      columnWidths: [colW, gapW, colW],
      borders: bordersNone,
      rows: [
        new TableRow({
          children: [
            new TableCell({ width: { size: colW, type: WidthType.DXA }, borders: bordersNone, verticalAlign: VerticalAlign.TOP, children: execLines }),
            new TableCell({ width: { size: gapW, type: WidthType.DXA }, borders: bordersNone, children: [new Paragraph({ children: [] })] }),
            new TableCell({ width: { size: colW, type: WidthType.DXA }, borders: bordersNone, verticalAlign: VerticalAlign.TOP, children: custLines }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({ width: { size: colW, type: WidthType.DXA }, borders: bordersNone, children: [new Paragraph({ spacing: { before: 240 }, children: [] })] }),
            new TableCell({ width: { size: gapW, type: WidthType.DXA }, borders: bordersNone, children: [new Paragraph({ children: [] })] }),
            new TableCell({ width: { size: colW, type: WidthType.DXA }, borders: bordersNone, children: [new Paragraph({ spacing: { before: 240 }, children: [] })] }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              width: { size: colW, type: WidthType.DXA },
              borders: bordersNone,
              verticalAlign: VerticalAlign.BOTTOM,
              children: [
                new Table({
                  width: { size: colW, type: WidthType.DXA },
                  columnWidths: [1950, 2500],
                  borders: bordersNone,
                  rows: [
                    new TableRow({
                      children: [
                        new TableCell({
                          width: { size: 1950, type: WidthType.DXA },
                          borders: sigLine,
                          margins: { bottom: 30, top: 0, left: 0, right: 0 },
                          verticalAlign: VerticalAlign.BOTTOM,
                          children: [buildSignatureParagraph(doc, 155, 64)],
                        }),
                        new TableCell({
                          width: { size: 2500, type: WidthType.DXA },
                          borders: sigLine,
                          margins: { bottom: 30, top: 0, left: 0, right: 0 },
                          verticalAlign: VerticalAlign.BOTTOM,
                          children: [
                            new Paragraph({
                              alignment: AlignmentType.RIGHT,
                              children: [run(esc(fopShort), { size: 17 })],
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                new Paragraph({ spacing: { before: 30 }, children: [run("М.П. (за наявності)", { size: 14, color: C.slate500 })] }),
              ],
            }),
            new TableCell({ width: { size: gapW, type: WidthType.DXA }, borders: bordersNone, children: [new Paragraph({ children: [] })] }),
            new TableCell({
              width: { size: colW, type: WidthType.DXA },
              borders: bordersNone,
              verticalAlign: VerticalAlign.BOTTOM,
              children: [
                new Table({
                  width: { size: colW, type: WidthType.DXA },
                  columnWidths: [1950, 2500],
                  borders: bordersNone,
                  rows: [
                    new TableRow({
                      children: [
                        new TableCell({
                          width: { size: 1950, type: WidthType.DXA },
                          borders: sigLine,
                          margins: { bottom: 30, top: 0, left: 0, right: 0 },
                          children: [new Paragraph({ children: [run("(підпис)", { size: 14, color: C.slate500 })] })],
                        }),
                        new TableCell({
                          width: { size: 2500, type: WidthType.DXA },
                          borders: sigLine,
                          margins: { bottom: 30, top: 0, left: 0, right: 0 },
                          children: [
                            new Paragraph({
                              alignment: AlignmentType.RIGHT,
                              children: [run(esc(buyer.contactPerson || ""), { size: 17 })],
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                new Paragraph({ spacing: { before: 30 }, children: [run("М.П. (за наявності)", { size: 14, color: C.slate500 })] }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  return out;
}

  const children: any[] = isInvoice ? [] : buildClassicActChildren(doc, fop, buyer, formattedDate, totalInWords);

  if (isInvoice) {
    // 1. Bank Details (Invoice only)
    children.push(bankDetailsTable(fop));

    // 2. Title & Date
    children.push(...headerBlock(true, doc.number, formattedDate));

    // 3. Requisites
    children.push(reqBlock(true, fop, buyer, doc.notes));

    // Spacing before items table
    children.push(new Paragraph({ spacing: { before: 120, after: 0 }, children: [] }));

    // 4. Items Table
    children.push(itemsTable(doc));

    // Spacing before totals
    children.push(new Paragraph({ spacing: { before: 100, after: 0 }, children: [] }));

    // 5. Totals (Right Aligned)
    children.push(totalsTable(doc.totalAmount));

    // Spacing before sum in words
    children.push(new Paragraph({ spacing: { before: 120, after: 0 }, children: [] }));

    // 6. Sum in words
    children.push(sumInWordsBox(totalInWords, true));

    // 8. Signatures Block
    children.push(...signatureBlock(true, fop, buyer, doc));
  }

  return new Document({
    creator: "Accounter",
    styles: {
      default: {
        document: {
          run: { font: FONT, size: 18, color: C.slate900 },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1000,
              bottom: 1000,
              left: 1134,
              right: 1134,
            },
          },
        },
        children,
      },
    ],
  });
}

export async function generateDocumentDocxBlob(doc: any): Promise<Blob> {
  const docxDocument = buildDocumentDocx(doc);
  return await Packer.toBlob(docxDocument);
}
