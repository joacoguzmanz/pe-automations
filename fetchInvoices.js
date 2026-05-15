import Airtable from "airtable";
import "dotenv/config";

const base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(
  process.env.AIRTABLE_BASE_ID,
);

const records = await base(process.env.COBRANZAS_TABLE_ID)
  .select({
    filterByFormula: `{Estado} = "ENVIADO"`,
    maxRecords: 5,
  })
  .all();

records.forEach((record) => {
  console.log({
    factura: record.get("Nº Factura"),
    importe: record.get("Importe"),
    email: record.get("Email"),
    consorcio: record.get("ConsName"),
    administrador: record.get("AdminName"),
    facturante: record.get("CuitName"),
  });
});
