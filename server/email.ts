import { storage } from "./storage";

interface TicketEmailParams {
  to: string;
  userName: string;
  eventTitle: string;
  eventDate: Date;
  eventLocation: string | null;
  ticketCode: string;
  paidAmount: number;
  platformFee: number;
  isRsvp: boolean;
}

export async function sendTicketConfirmationEmail(params: TicketEmailParams): Promise<void> {
  const {
    to,
    userName,
    eventTitle,
    eventDate,
    eventLocation,
    ticketCode,
    paidAmount,
    platformFee,
    isRsvp,
  } = params;

  const dateStr = eventDate.toLocaleDateString("en-GB", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const timeStr = eventDate.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const subject = isRsvp
    ? `RSVP Confirmed: ${eventTitle}`
    : `Ticket Confirmed: ${eventTitle} - Receipt`;

  const receiptSection = !isRsvp
    ? `
    <div style="background-color:#f8f8f8;border-radius:12px;padding:20px;margin:20px 0;">
      <h3 style="margin:0 0 12px;color:#333;font-size:14px;text-transform:uppercase;letter-spacing:1px;">Payment Receipt</h3>
      <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #e5e5e5;">
        <span style="color:#666;">Event Ticket</span>
        <span style="color:#333;font-weight:600;">$${paidAmount.toFixed(2)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #e5e5e5;">
        <span style="color:#999;">Service fee (included)</span>
        <span style="color:#999;">$${platformFee.toFixed(2)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;padding:12px 0 0;">
        <span style="color:#333;font-weight:700;font-size:16px;">Total Charged</span>
        <span style="color:#F08C6A;font-weight:700;font-size:18px;">$${paidAmount.toFixed(2)}</span>
      </div>
    </div>`
    : "";

  const html = `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8"></head>
  <body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background-color:#f5f5f5;">
    <div style="max-width:500px;margin:0 auto;padding:24px;">
      <div style="background-color:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">
        <div style="background:linear-gradient(135deg,#F08C6A,#e07856);padding:32px;text-align:center;">
          <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:700;">VillaGo</h1>
          <p style="margin:8px 0 0;color:rgba(255,255,255,0.9);font-size:14px;">${isRsvp ? "RSVP Confirmed" : "Ticket Confirmed"}</p>
        </div>
        <div style="padding:28px;">
          <p style="color:#333;font-size:16px;margin:0 0 20px;">Hi ${userName},</p>
          <p style="color:#555;font-size:14px;line-height:1.6;margin:0 0 20px;">
            ${isRsvp ? "Your RSVP has been confirmed!" : "Your ticket purchase is confirmed!"} Here are your details:
          </p>
          <div style="background-color:#FFF5F2;border-radius:16px;padding:24px;text-align:center;margin:0 0 20px;">
            <p style="color:#F08C6A;font-size:11px;text-transform:uppercase;letter-spacing:2px;margin:0 0 4px;">Your Ticket Code</p>
            <h2 style="color:#333;font-size:28px;letter-spacing:3px;margin:0;font-weight:700;">${ticketCode}</h2>
            <p style="color:#999;font-size:12px;margin:8px 0 0;">Show this code at the event entrance</p>
          </div>
          <div style="background-color:#f8f8f8;border-radius:12px;padding:16px;margin:0 0 20px;">
            <h3 style="margin:0 0 12px;color:#333;font-size:16px;font-weight:600;">${eventTitle}</h3>
            <div style="display:flex;align-items:center;gap:8px;margin:8px 0;">
              <span style="color:#999;font-size:13px;">Date:</span>
              <span style="color:#333;font-size:13px;">${dateStr} at ${timeStr}</span>
            </div>
            ${eventLocation ? `<div style="display:flex;align-items:center;gap:8px;margin:8px 0;"><span style="color:#999;font-size:13px;">Location:</span><span style="color:#333;font-size:13px;">${eventLocation}</span></div>` : ""}
          </div>
          ${receiptSection}
          <p style="color:#999;font-size:12px;line-height:1.6;margin:20px 0 0;text-align:center;">
            Questions? Contact the event organizer directly from the event page in the VillaGo app.
          </p>
        </div>
        <div style="background-color:#f8f8f8;padding:20px;text-align:center;">
          <p style="margin:0;color:#999;font-size:12px;">&copy; ${new Date().getFullYear()} VillaGo. All rights reserved.</p>
        </div>
      </div>
    </div>
  </body>
  </html>`;

  console.log(`[EMAIL] Sending ${subject} to ${to}`);
  console.log(`[EMAIL] Ticket: ${ticketCode} | Event: ${eventTitle} | Amount: $${paidAmount.toFixed(2)}`);

  if (process.env.SENDGRID_API_KEY) {
    try {
      const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: to }] }],
          from: { email: process.env.SENDER_EMAIL || "noreply@villago.io", name: "VillaGo" },
          subject,
          content: [{ type: "text/html", value: html }],
        }),
      });
      if (res.ok) {
        console.log(`[EMAIL] Successfully sent to ${to}`);
      } else {
        console.error(`[EMAIL] SendGrid error: ${res.status}`);
      }
    } catch (err) {
      console.error("[EMAIL] Failed to send:", err);
    }
  } else {
    console.log(`[EMAIL] No email service configured — email logged to console only`);
    console.log(`[EMAIL] To enable emails, set SENDGRID_API_KEY and SENDER_EMAIL env vars`);
  }
}
