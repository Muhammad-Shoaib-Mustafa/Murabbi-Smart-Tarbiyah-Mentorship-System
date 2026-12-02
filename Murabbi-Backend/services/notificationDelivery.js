
const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');

const NotificationPreference = require('../models/NotificationPreference');

let emailTransporter = null;

// ==========================================
// MURABBI LOGO CONFIGURATION
// ==========================================

const logoPath = process.env.MURABBI_LOGO_PATH
  ? path.resolve(process.env.MURABBI_LOGO_PATH)
  : path.resolve(__dirname, '..', '..', 'frontend', 'public', 'logo.png');

function getLogoAttachment() {
  if (!fs.existsSync(logoPath)) {
    console.error('ERROR: Murabbi logo file not found!');
    return [];
  }

  try {
    const logoBuffer = fs.readFileSync(logoPath);

    if (!logoBuffer || logoBuffer.length === 0) {
      console.error('ERROR: Murabbi logo file is empty!');
      return [];
    }

    console.log('Murabbi logo loaded successfully.');
    console.log('Logo size:', logoBuffer.length, 'bytes');

    return [
      {
        filename: 'murabbi-logo.png',
        content: logoBuffer,
        contentType: 'image/png',
        contentDisposition: 'inline',
        cid: 'murabbi-logo'
      }
    ];

  } catch (error) {
    console.error('Murabbi logo loading error:', error.message);
    return [];
  }
}

// ==========================================
// GMAIL SMTP CONFIGURATION
// ==========================================

function getEmailTransporter() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  if (!emailTransporter) {
    emailTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  return emailTransporter;
}

// ==========================================
// HTML SECURITY
// ==========================================

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

// ==========================================
// EMAIL TEMPLATE
// ==========================================

function getEmailTemplate({
  title,
  message,
  isTest = false,
  dashboardUrl = '',
  showLogo = true
}) {
  const safeTitle = escapeHtml(title);
  const safeMessage = escapeHtml(message);

  const logo = showLogo
    ? `
      <img
        src="cid:murabbi-logo"
        width="110"
        alt="Murabbi Logo"
        style="
          display:block;
          width:110px;
          max-width:110px;
          height:auto;
          margin:0 auto 15px;
          border:0;
          outline:none;
        "
      />
    `
    : '';

  const button = dashboardUrl
    ? `
      <div style="text-align:center;margin-top:28px;">
        <a
          href="${escapeHtml(dashboardUrl)}"
          style="
            display:inline-block;
            background:#4F46E5;
            color:#ffffff;
            text-decoration:none;
            padding:14px 28px;
            border-radius:8px;
            font-size:14px;
            font-weight:bold;
          "
        >
          Open Murabbi Dashboard
        </a>
      </div>
    `
    : '';

  return `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${safeTitle}</title>
  </head>

  <body style="
    margin:0;
    padding:0;
    background-color:#F3F4FA;
    font-family:Arial,Helvetica,sans-serif;
    color:#252B45;
  ">

    <table
      role="presentation"
      width="100%"
      cellpadding="0"
      cellspacing="0"
      style="background-color:#F3F4FA;padding:35px 12px;"
    >
      <tr>
        <td align="center">

          <table
            role="presentation"
            width="100%"
            cellpadding="0"
            cellspacing="0"
            style="max-width:600px;"
          >

            <!-- BRAND HEADER -->

            <tr>
              <td
                align="center"
                style="
                  padding:30px 15px;
                  background-color:#EEF0FF;
                  border-radius:14px 14px 0 0;
                "
              >

                ${logo}

                <div style="
                  font-size:25px;
                  font-weight:800;
                  letter-spacing:2px;
                  color:#3730A3;
                ">
                  MURABBI
                </div>

                <div style="
                  margin-top:7px;
                  font-size:12px;
                  color:#64748B;
                  letter-spacing:0.5px;
                ">
                  AI Smart Tarbiyah Mentor System
                </div>

              </td>
            </tr>

            <!-- MAIN CONTENT -->

            <tr>
              <td style="
                background:#FFFFFF;
                padding:35px 32px;
                border:1px solid #E7E8F0;
              ">

                <div style="
                  display:inline-block;
                  padding:7px 12px;
                  background:#EEF2FF;
                  color:#4338CA;
                  border-radius:20px;
                  font-size:11px;
                  font-weight:bold;
                  letter-spacing:1px;
                ">
                  ${isTest ? 'EMAIL TEST' : 'MURABBI NOTIFICATION'}
                </div>

                <h1 style="
                  margin:22px 0 12px;
                  color:#252B45;
                  font-size:23px;
                  line-height:1.4;
                  font-weight:700;
                ">
                  ${isTest ? 'Your email is connected!' : safeTitle}
                </h1>

                <p style="
                  margin:0;
                  color:#64748B;
                  font-size:15px;
                  line-height:1.8;
                ">
                  ${safeMessage}
                </p>

                ${!isTest ? `
                  <div style="
                    margin-top:25px;
                    padding:18px;
                    background:#F8F9FF;
                    border:1px solid #E5E7F5;
                    border-left:4px solid #6366F1;
                    border-radius:8px;
                  ">

                    <div style="
                      color:#64748B;
                      font-size:11px;
                      font-weight:bold;
                      letter-spacing:1px;
                      margin-bottom:9px;
                    ">
                      YOUR REMINDER
                    </div>

                    <div style="
                      color:#3730A3;
                      font-size:15px;
                      line-height:1.6;
                      font-weight:600;
                    ">
                      ${safeTitle}
                    </div>

                  </div>
                ` : ''}

                ${button}

                <p style="
                  margin:30px 0 0;
                  color:#64748B;
                  font-size:13px;
                  line-height:1.7;
                ">
                  Stay consistent, keep learning, and continue
                  making progress with Murabbi.
                </p>

              </td>
            </tr>

            <!-- FOOTER -->

            <tr>
              <td
                align="center"
                style="
                  padding:24px 20px;
                  background:#FFFFFF;
                  border:1px solid #E7E8F0;
                  border-top:0;
                  border-radius:0 0 14px 14px;
                "
              >

                <div style="
                  color:#3730A3;
                  font-size:13px;
                  font-weight:bold;
                ">
                  Murabbi AI Smart Tarbiyah Mentor System
                </div>

                <p style="
                  margin:9px 0 0;
                  color:#94A3B8;
                  font-size:11px;
                  line-height:1.6;
                ">
                  This is an automated notification from Murabbi.
                  Please do not reply to this email.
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
}

// ==========================================
// TEST GMAIL CONNECTION
// ==========================================

async function sendTestEmail(to) {
  const transporter = getEmailTransporter();

  if (!transporter) {
    throw new Error('Gmail SMTP credentials are missing');
  }

  if (!to) {
    throw new Error('Recipient email address is required');
  }

  await transporter.verify();

  const attachments = getLogoAttachment();

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to,
    subject: 'Murabbi | Email Configuration Test',

    text:
      'Your Murabbi Gmail notification system is working successfully.',

    attachments,

    html: getEmailTemplate({
      title: 'Email Configuration Test',
      message:
        'Your Murabbi Gmail notification system is working successfully.',
      isTest: true,
      showLogo: attachments.length > 0
    })
  });

  if (!info.accepted || info.accepted.length === 0) {
    throw new Error('Gmail did not accept the test email');
  }

  return {
    messageId: info.messageId,
    accepted: info.accepted
  };
}

// ==========================================
// SEND EMAIL NOTIFICATION
// ==========================================

async function sendEmail(user, notification) {
  const transporter = getEmailTransporter();

  if (!transporter) {
    throw new Error('Gmail SMTP credentials are missing');
  }

  if (!user?.email) {
    throw new Error('Recipient email address is missing');
  }

  const title = notification.title || 'Murabbi Notification';
  const message = notification.message || '';

  const frontendUrl = process.env.FRONTEND_URL;

  let dashboardUrl = '';

  if (frontendUrl && notification.link) {
    try {
      const url = new URL(notification.link, frontendUrl);
      const baseUrl = new URL(frontendUrl);

      if (
        url.origin === baseUrl.origin &&
        ['http:', 'https:'].includes(url.protocol)
      ) {
        dashboardUrl = url.toString();
      }
    } catch (error) {
      console.warn(
        'Invalid Murabbi dashboard URL:',
        error.message
      );
    }
  }

  const attachments = getLogoAttachment();

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: user.email,
    subject: title,

    text: `${title}\n\n${message}`,

    attachments,

    html: getEmailTemplate({
      title,
      message,
      dashboardUrl,
      showLogo: attachments.length > 0
    })
  });

  if (!info.accepted || info.accepted.length === 0) {
    throw new Error('Gmail did not accept the notification email');
  }

  return {
    success: true,
    messageId: info.messageId
  };
}

// ==========================================
// DELIVER NOTIFICATIONS
// EMAIL + IN-APP ONLY
// ==========================================

async function deliverNotification(
  user,
  notification,
  channels = []
) {
  const preference = await NotificationPreference.findOne({
    user: user._id
  });

  const results = {};

  for (const channel of channels) {
    try {

      // IN-APP NOTIFICATION

      if (channel === 'inapp') {
        results.inapp = {
          success: true
        };

        continue;
      }

      // PUSH AND WHATSAPP TEMPORARILY DISABLED

      if (channel === 'push' || channel === 'whatsapp') {
        results[channel] = {
          success: false,
          reason: `${channel} notifications are temporarily disabled`
        };

        continue;
      }

      // EMAIL NOTIFICATION

      if (channel === 'email') {
        const emailEnabled = preference
          ? preference.emailEnabled !== false
          : true;

        if (!emailEnabled) {
          results.email = {
            success: false,
            reason: 'Email notifications are disabled in user preferences'
          };

          continue;
        }

        results.email = await sendEmail(user, notification);

        continue;
      }

      // UNKNOWN CHANNEL

      results[channel] = {
        success: false,
        reason: 'Unsupported notification channel'
      };

    } catch (error) {
      console.error(
        `Murabbi ${channel} notification error:`,
        error.message
      );

      results[channel] = {
        success: false,
        reason: error.message
      };
    }
  }

  // SAVE DELIVERY RESULTS

  notification.delivery = {
    ...(notification.delivery?.toObject?.() || notification.delivery || {}),
    ...results
  };

  await notification.save();

  return results;
}

// ==========================================
// EXPORTS
// ==========================================

/* ==========================================
   SEND EMAIL VERIFICATION OTP
========================================== */

async function sendVerificationEmail(user, otp) {
  const transporter = getEmailTransporter();

  if (!transporter) {
    // Local development without SMTP: print the code so accounts can still
    // be verified. Never do this in production.
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[Murabbi DEV] email verification code for ${user?.email}: ${otp}`);
      return { messageId: 'dev-console' };
    }
    throw new Error("Gmail SMTP credentials are missing");
  }

  if (!user?.email || !otp) {
    throw new Error("Recipient email and verification code are required");
  }

  const safeName = escapeHtml(user.fullName || "Murabbi User");
  const safeOtp = escapeHtml(otp);

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: user.email,
    subject: "Murabbi | Email Verification Code",

    text:
      `Hello ${user.fullName || "Murabbi User"},\n\n` +
      `Your Murabbi email verification code is: ${otp}\n\n` +
      `This code expires in 10 minutes. Do not share it with anyone.`,

    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:30px;background:#f3f7f4;font-family:Arial,sans-serif;color:#24352c;">

        <div style="max-width:520px;margin:auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e9e4;">

          <div style="background:#0d3b29;padding:28px;text-align:center;">
            <h1 style="margin:0;color:#f3c63f;letter-spacing:3px;">MURABBI</h1>
            <p style="margin:8px 0 0;color:#ffffff;font-size:13px;">
              Smart Tarbiyah Mentorship System
            </p>
          </div>

          <div style="padding:32px;">
            <h2 style="color:#0d3b29;">Verify Your Email</h2>

            <p style="line-height:1.7;color:#53645a;">
              Hello ${safeName},<br>
              Thank you for registering with Murabbi.
              Enter the verification code below to activate your account.
            </p>

            <div style="margin:28px 0;padding:22px;text-align:center;background:#f4f8f5;border:1px solid #dce8df;border-radius:10px;">
              <div style="font-size:12px;color:#647568;letter-spacing:2px;font-weight:bold;">
                YOUR VERIFICATION CODE
              </div>

              <div style="margin-top:12px;font-size:34px;font-weight:bold;letter-spacing:9px;color:#0d3b29;">
                ${safeOtp}
              </div>
            </div>

            <p style="font-size:14px;color:#647568;line-height:1.7;">
              This code expires in <strong>10 minutes</strong>.
              If you did not request this code, please ignore this email.
            </p>

            <p style="margin-top:28px;color:#0d3b29;font-weight:bold;">
              The Murabbi Team
            </p>
          </div>

          <div style="padding:18px;text-align:center;background:#f4f8f5;color:#849188;font-size:11px;">
            Automated email from Murabbi. Please do not reply.
          </div>

        </div>
      </body>
      </html>
    `
  });

  if (!info.accepted || info.accepted.length === 0) {
    throw new Error("Gmail did not accept the verification email");
  }

  return {
    success: true,
    messageId: info.messageId
  };
}
// ==========================================
// SEND PASSWORD RESET OTP
// ==========================================

async function sendPasswordResetEmail(user, otp) {
  const transporter = getEmailTransporter();

  if (!transporter) {
    // Local development without SMTP: print the code so accounts can still
    // be verified. Never do this in production.
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[Murabbi DEV] password reset code for ${user?.email}: ${otp}`);
      return { messageId: 'dev-console' };
    }
    throw new Error("Gmail SMTP credentials are missing");
  }

  if (!user?.email || !otp) {
    throw new Error("Recipient email and reset code are required");
  }

  const safeName = escapeHtml(user.fullName || "Murabbi User");
  const safeOtp = escapeHtml(otp);

  const attachments = getLogoAttachment();

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: user.email,
    subject: "Murabbi | Password Reset Code",

    text:
      `Hello ${user.fullName || "Murabbi User"},\n\n` +
      `Your Murabbi password reset code is: ${otp}\n\n` +
      `This code expires in 10 minutes. Do not share it with anyone.\n` +
      `If you did not request a password reset, ignore this email.`,

    attachments,

    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>

      <body style="margin:0;padding:30px;background:#f3f7f4;font-family:Arial,sans-serif;color:#24352c;">

        <div style="max-width:520px;margin:auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e9e4;">

          <div style="background:#0d3b29;padding:28px;text-align:center;">
            <h1 style="margin:0;color:#f3c63f;letter-spacing:3px;">MURABBI</h1>
            <p style="margin:8px 0 0;color:#ffffff;font-size:13px;">
              Smart Tarbiyah Mentorship System
            </p>
          </div>

          <div style="padding:32px;">
            <h2 style="color:#0d3b29;">Reset Your Password</h2>

            <p style="line-height:1.7;color:#53645a;">
              Hello ${safeName},<br>
              We received a request to reset your Murabbi account password.
              Enter the code below to continue.
            </p>

            <div style="margin:28px 0;padding:22px;text-align:center;background:#f4f8f5;border:1px solid #dce8df;border-radius:10px;">

              <div style="font-size:12px;color:#647568;letter-spacing:2px;font-weight:bold;">
                YOUR PASSWORD RESET CODE
              </div>

              <div style="margin-top:12px;font-size:34px;font-weight:bold;letter-spacing:9px;color:#0d3b29;">
                ${safeOtp}
              </div>

            </div>

            <p style="font-size:14px;color:#647568;line-height:1.7;">
              This code expires in <strong>10 minutes</strong>.
              Never share this code with anyone.
            </p>

            <p style="font-size:14px;color:#647568;line-height:1.7;">
              If you did not request a password reset, you can safely ignore this email.
            </p>

            <p style="margin-top:28px;color:#0d3b29;font-weight:bold;">
              The Murabbi Team
            </p>
          </div>

          <div style="padding:18px;text-align:center;background:#f4f8f5;color:#849188;font-size:11px;">
            Automated email from Murabbi. Please do not reply.
          </div>

        </div>
      </body>
      </html>
    `
  });

  if (!info.accepted || info.accepted.length === 0) {
    throw new Error("Gmail did not accept the password reset email");
  }

   return {
    success: true,
    messageId: info.messageId
  };
}

module.exports = {
  deliverNotification,
  sendTestEmail,
  sendVerificationEmail,
  sendPasswordResetEmail
};