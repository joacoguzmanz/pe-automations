import Airtable from "airtable";
import { Resend } from "resend";
import "dotenv/config";

const base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(
  process.env.AIRTABLE_BASE_ID,
);
const resend = new Resend(process.env.RESEND_API_KEY);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const scheduledAt = new Date("2026-05-15T03:30:00.000Z").toISOString();

const records = await base(process.env.COBRANZAS_TABLE_ID)
  .select({
    filterByFormula: `{Estado} = "ENVIADO"`,
    maxRecords: 1,
  })
  .all();

const grouped = {};

records.forEach((record) => {
  const email = record.get("Email")?.[0];
  if (!email) return;

  if (!grouped[email]) {
    grouped[email] = {
      adminName: record.get("AdminName"),
      invoices: [],
    };
  }

  grouped[email].invoices.push({
    factura: record.get("Nº Factura") ?? "—",
    consorcio: record.get("ConsName")?.[0] ?? "—",
    importe: record.get("Importe") ?? 0,
  });
});

const formatCurrency = (amount) => `$${amount.toLocaleString("es-AR")}`;

for (const [email, data] of Object.entries(grouped)) {
  data.invoices.sort((a, b) => a.factura - b.factura);
  const rows = data.invoices
    .map(
      (inv) => `
    <tr>
        <td style="padding: 8px; border: 1px solid #ddd;">${inv.factura}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${inv.consorcio}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${formatCurrency(inv.importe)}</td>
      </tr>`,
    )
    .join("");

  const total = data.invoices.reduce((sum, inv) => sum + inv.importe, 0);

  const html = `
    <p>Buenas tardes,</p>
    <p>Tenemos las siguientes facturas pendientes de pago:</p>
    <table style="border-collapse: collapse; width: 100%;">
      <thead>
        <tr>
          <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Nº Factura</th>
          <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Consorcio</th>
          <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Importe</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
        <tr>
          <td colspan="2" style="padding: 8px; border: 1px solid #ddd;"><strong>Total</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>${formatCurrency(total)}</strong></td>
        </tr>
      </tbody>
    </table>
    <p>Me avisan la fecha de pago por favor. Si las facturas ya fueron abonadas solicito comprobantes.</p>
    <p>Saludos,<br>Joaquin</p>
  `;

  const { error } = await resend.emails.send({
    from: "Portero Eléctrico <noreply@mail.porteroelectrico.com>",
    to: "joaquingusman77@gmail.com",
    subject: "Facturas pendientes de pago",
    html,
    scheduledAt
  });

  if (error) {
    console.error(`Error sending to ${email}:`, error);
  } else {
    console.log(`Email sent to ${email} (${data.adminName})`);
  }

  await sleep(300);
}
