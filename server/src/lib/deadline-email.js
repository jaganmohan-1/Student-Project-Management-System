import nodemailer from "nodemailer";

let transporter;

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const from = process.env.MAIL_FROM;
  if (!host || !from) return null;

  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: process.env.SMTP_SECURE === "true" || port === 465,
      auth: process.env.SMTP_USER && process.env.SMTP_PASS
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }

  return transporter;
}

export async function sendDeadlineReminder({ user, project, daysBefore }) {
  const mailer = getTransporter();
  const timing = daysBefore === 0 ? "today" : `in ${daysBefore} day${daysBefore === 1 ? "" : "s"}`;
  const subject = `Project deadline ${timing}: ${project.title}`;
  const appUrl = (process.env.APP_URL || process.env.CLIENT_URL || "http://localhost:5174").replace(/\/$/, "");
  const projectUrl = `${appUrl}/dashboard/projects/${encodeURIComponent(project.id)}`;
  const text = [
    `Hello ${user.profile?.displayName || "there"},`,
    "",
    `The project “${project.title}” is due ${timing} (${project.deadline}).`,
    "",
    `Open your project: ${projectUrl}`,
    "",
    "You can change deadline reminder timing in ProjectHub settings.",
  ].join("\n");

  if (!mailer) {
    if (process.env.NODE_ENV === "production") throw new Error("SMTP_HOST and MAIL_FROM must be configured to send deadline emails.");
    console.info(`[deadline-reminder-preview] To: ${user.email}\n${subject}\n${text}`);
    return false;
  }

  await mailer.sendMail({ from: process.env.MAIL_FROM, to: user.email, subject, text });
  return true;
}