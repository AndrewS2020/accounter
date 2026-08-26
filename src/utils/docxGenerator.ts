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
} from "docx";
import { numberToWordsUk, formatCurrencyUk } from "./numberToWordsUk";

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

  const header = new TableRow({
    children: [
      new TableCell({
        width: { size: colWidths[0], type: WidthType.DXA },
        borders: tableBordersAll800,
        margins: cellMargins,
        shading: { type: ShadingType.CLEAR, color: "auto", fill: C.slate100 },
        verticalAlign: VerticalAlign.CENTER,
        children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run("№", { bold: true, size: 17 })] })],
      }),
      new TableCell({
        width: { size: colWidths[1], type: WidthType.DXA },
        borders: tableBordersAll800,
        margins: cellMargins,
        shading: { type: ShadingType.CLEAR, color: "auto", fill: C.slate100 },
        verticalAlign: VerticalAlign.CENTER,
        children: [new Paragraph({ alignment: AlignmentType.LEFT, children: [run("Найменування робіт / послуг", { bold: true, size: 17 })] })],
      }),
      new TableCell({
        width: { size: colWidths[2], type: WidthType.DXA },
        borders: tableBordersAll800,
        margins: cellMargins,
        shading: { type: ShadingType.CLEAR, color: "auto", fill: C.slate100 },
        verticalAlign: VerticalAlign.CENTER,
        children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run("К-сть", { bold: true, size: 17 })] })],
      }),
      new TableCell({
        width: { size: colWidths[3], type: WidthType.DXA },
        borders: tableBordersAll800,
        margins: cellMargins,
        shading: { type: ShadingType.CLEAR, color: "auto", fill: C.slate100 },
        verticalAlign: VerticalAlign.CENTER,
        children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run("Од.", { bold: true, size: 17 })] })],
      }),
      new TableCell({
        width: { size: colWidths[4], type: WidthType.DXA },
        borders: tableBordersAll800,
        margins: cellMargins,
        shading: { type: ShadingType.CLEAR, color: "auto", fill: C.slate100 },
        verticalAlign: VerticalAlign.CENTER,
        children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run("Ціна, грн", { bold: true, size: 17 })] })],
      }),
      new TableCell({
        width: { size: colWidths[5], type: WidthType.DXA },
        borders: tableBordersAll800,
        margins: cellMargins,
        shading: { type: ShadingType.CLEAR, color: "auto", fill: C.slate100 },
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

// 6. Sum in words container
function sumInWordsBox(totalInWords: string) {
  const boxBorder = {
    top: borderSolid200,
    bottom: borderSolid200,
    left: borderSolid200,
    right: borderSolid200,
  };

  return new Table({
    width: { size: PAGE_WIDTH, type: WidthType.DXA },
    columnWidths: [PAGE_WIDTH],
    borders: boxBorder,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: PAGE_WIDTH, type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, color: "auto", fill: C.slate50 },
            margins: { top: 80, bottom: 80, left: 120, right: 120 },
            borders: boxBorder,
            children: [
              new Paragraph({
                children: [
                  run("Сума прописом: ", { bold: true, size: 17, color: C.slate700 }),
                  run(totalInWords, { italics: true, size: 17, color: C.slate900 }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

// 7. Act mandatory clause
function actClauseBox(actText?: string) {
  const leftThickBorder = {
    left: { style: BorderStyle.SINGLE, size: 24, color: C.slate800 },
    top: borderNone,
    bottom: borderNone,
    right: borderNone,
  };

  return new Table({
    width: { size: PAGE_WIDTH, type: WidthType.DXA },
    columnWidths: [PAGE_WIDTH],
    borders: leftThickBorder,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: PAGE_WIDTH, type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, color: "auto", fill: C.slate50 },
            margins: { top: 90, bottom: 90, left: 140, right: 120 },
            borders: leftThickBorder,
            children: [
              new Paragraph({
                children: [
                  run(
                    esc(
                      actText ||
                        "Послуги надані в повному обсязі та в установлені строки. Замовник претензій щодо обсягу, якості та строків надання послуг не має."
                    ),
                    { size: 17, color: C.slate800, bold: true }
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

// 8. Signatures Block
function signatureBlock(isInvoice: boolean, fop: any, buyer: any) {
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
    const col1 = 1500;
    const col2 = 3700;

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
                          children: [new Paragraph({ children: [run("(підпис)", { size: 14, color: C.slate500 })] })],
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
  const subCol1 = 1300;
  const subCol2 = 3100;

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
                        children: [new Paragraph({ children: [run("(підпис)", { size: 14, color: C.slate500 })] })],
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

  const children: any[] = [];

  // 1. Bank Details (Invoice only)
  if (isInvoice) {
    children.push(bankDetailsTable(fop));
  }

  // 2. Title & Date
  children.push(...headerBlock(isInvoice, doc.number, formattedDate));

  // 3. Requisites
  children.push(reqBlock(isInvoice, fop, buyer, doc.notes));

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
  children.push(sumInWordsBox(totalInWords));

  // 7. Act Clause (Act only)
  if (!isInvoice) {
    children.push(new Paragraph({ spacing: { before: 120, after: 0 }, children: [] }));
    children.push(actClauseBox(doc.actText));
  }

  // 8. Signatures Block
  children.push(...signatureBlock(isInvoice, fop, buyer));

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
