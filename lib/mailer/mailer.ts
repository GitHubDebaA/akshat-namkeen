import nodemailer from "nodemailer";

function createTransporter() {
    return nodemailer.createTransport({
        service: "gmail",
        pool: true,
        auth: {
            user: process.env.EMAIL_USER!,
            pass: process.env.EMAIL_PASS!,
        },
    });
}

export async function sendEmail({
    to,
    subject,
    html,
    replyTo,
}: {
    to: string | string[];
    subject: string;
    html: string;
    replyTo?: string;
}) {
    const recipients = (Array.isArray(to) ? to : [to]).filter(Boolean);
    if (recipients.length === 0) return;

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.warn("[Email Skipped - Missing EMAIL_USER or EMAIL_PASS]", {
            to: recipients,
            subject,
        });
        return;
    }

    try {
        const transporter = createTransporter();
        await transporter.sendMail({
            from: `"Akshat Namkeen" <${process.env.EMAIL_USER}>`,
            to: recipients.join(", "),
            subject,
            html,
            ...(replyTo ? { replyTo } : {}),
        });
    } catch (error) {
        console.error("[Email Delivery Failed]", { to: recipients, subject, error });
    }
}