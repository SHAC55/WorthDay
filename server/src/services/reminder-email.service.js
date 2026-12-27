
import { sendEmail } from "./email.service.js";

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });

export const sendTaskReminderEmail = async ({ to, task }) => {
  const name = escapeHtml(task.creator.name);
  const title = escapeHtml(task.title);
  const priority = escapeHtml(task.priority);
  const description = escapeHtml(
    task.description || "No description provided."
  );

  const dueDate = task.dueDate
    ? new Date(task.dueDate).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "Not specified";

  const formattedDueDate = escapeHtml(dueDate);

  const priorityColors = {
    LOW: "#64748b",
    MEDIUM: "#2563eb",
    HIGH: "#d97706",
    URGENT: "#dc2626",
  };

  const priorityColor =
    priorityColors[task.priority] || "#64748b";

  const subject = `Reminder: ${task.title}`;

  const text = `
Hello ${task.creator.name},

This is a friendly reminder about your task.

Task: ${task.title}
Priority: ${task.priority}
Due date: ${dueDate}
Description: ${task.description || "No description provided."}

Open Worthday to review your task.

Worthday Team
  `.trim();

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} - Worthday Reminder</title>
</head>

<body style="margin:0; padding:0; background-color:#f5f4f0; font-family:Arial,Helvetica,sans-serif; color:#171717;">

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
    style="background-color:#f5f4f0; padding:40px 16px;">

    <tr>
      <td align="center">

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
          style="max-width:560px; background-color:#ffffff; border:1px solid #e8e6e1; border-radius:12px; overflow:hidden;">

          <!-- Header -->
          <tr>
            <td style="padding:28px 32px; border-bottom:1px solid #eeeeeb;">

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <span style="font-size:23px; font-weight:700; letter-spacing:-0.8px; color:#171717;">
                      worthday<span style="color:#d4a72c;">.</span>
                    </span>
                  </td>

                  <td align="right">
                    <span style="font-size:11px; color:#777777; letter-spacing:1px; text-transform:uppercase;">
                      Task notification
                    </span>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Main content -->
          <tr>
            <td style="padding:36px 32px 24px;">

              <p style="margin:0 0 12px; font-size:12px; font-weight:700; letter-spacing:1.5px; color:#a17b19; text-transform:uppercase;">
                A gentle reminder
              </p>

              <h1 style="margin:0 0 14px; font-size:27px; line-height:1.3; letter-spacing:-0.8px; color:#171717;">
                Don't forget your task.
              </h1>

              <p style="margin:0 0 28px; font-size:15px; line-height:1.7; color:#666666;">
                Hello ${name}, here's a reminder about something you planned to get done.
              </p>

              <!-- Task card -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0"
                style="border:1px solid #e9e7e1; border-radius:9px;">

                <tr>
                  <td style="padding:22px;">

                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                      <tr>
                        <td>
                          <span style="font-size:11px; font-weight:700; color:#888888; letter-spacing:1px; text-transform:uppercase;">
                            Your task
                          </span>
                        </td>

                        <td align="right">
                          <span style="display:inline-block; padding:6px 10px; border-radius:20px; background-color:#f5f5f5; color:${priorityColor}; font-size:11px; font-weight:700;">
                            ${priority}
                          </span>
                        </td>
                      </tr>
                    </table>

                    <h2 style="margin:17px 0 10px; font-size:20px; line-height:1.4; color:#171717;">
                      ${title}
                    </h2>

                    <p style="margin:0 0 22px; font-size:14px; line-height:1.7; color:#777777;">
                      ${description}
                    </p>

                    <div style="border-top:1px solid #eeeeeb; padding-top:17px;">

                      <p style="margin:0 0 6px; font-size:11px; color:#888888; text-transform:uppercase; letter-spacing:0.8px;">
                        Due date
                      </p>

                      <p style="margin:0; font-size:14px; font-weight:600; color:#333333;">
                        ${formattedDueDate}
                      </p>

                    </div>

                  </td>
                </tr>
              </table>

              <p style="margin:26px 0 0; font-size:14px; line-height:1.7; color:#666666;">
                A little progress every day adds up. Take a moment to review your task and keep moving forward.
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:24px 32px; background-color:#fafaf8; border-top:1px solid #eeeeeb;">

              <p style="margin:0 0 8px; font-size:13px; font-weight:600; color:#333333;">
                Make every day count.
              </p>

              <p style="margin:0; font-size:12px; line-height:1.6; color:#888888;">
                You're receiving this email because you scheduled a task reminder on Worthday.
              </p>

              <p style="margin:18px 0 0; font-size:12px; color:#aaaaaa;">
                © ${new Date().getFullYear()} Worthday. All rights reserved.
              </p>

            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>
  `;

  await sendEmail({
    to,
    subject,
    text,
    html,
  });
};
