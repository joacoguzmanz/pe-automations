import "dotenv/config";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const { data, error } = await resend.emails.send({
  from: "Portero Eléctrico <noreply@mail.porteroelectrico.com>",
  to: "joaquingusman77@gmail.com",
  subject: "Test email",
  html: "<p>If you got this, it works.</p>",
});

if (error) {
  console.error("Error: ", error);
} else {
  console.log("Email sent: ", data);
}
