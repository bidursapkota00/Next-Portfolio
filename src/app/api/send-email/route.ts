import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { EmailTemplate } from "@/components/email/contact-form";
import { contactSchema } from "@/schema/contact-schema";

const resend = new Resend(process.env.RESEND_API_KEY);

// Add your allowed origins
const ALLOWED_ORIGINS = [process.env.NEXT_PUBLIC_SITE_URL];

export async function POST(request: NextRequest) {
  try {
    // Check origin
    const origin = request.headers.get("origin");
    const referer = request.headers.get("referer");

    // Verify request is from allowed origin
    const isAllowedOrigin = ALLOWED_ORIGINS.some(
      (allowed) => origin === allowed || referer?.startsWith(allowed || ""),
    );

    if (!isAllowedOrigin) {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden",
          issues: ["Access denied"],
        },
        { status: 403 },
      );
    }

    // Validate form data
    const body = await request.json();
    const parsed = contactSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid form data",
          issues: parsed.error.issues.map((issue) => issue.message),
        },
        { status: 400 },
      );
    }

    const { name, email, subject, source, message } = parsed.data;

    // Send email
    await resend.emails.send({
      from: `${source} <${process.env.FROM_EMAIL}>`,
      to: `${process.env.TO_EMAIL}`,
      subject,
      react: EmailTemplate({ name, email, message }),
    });

    return NextResponse.json(
      {
        success: true,
        message: "Email Sent Successfully!",
      },
      {
        status: 200,
      },
    );
  } catch (error) {
    console.error("Email sending error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to send email. Please try again later.",
        issues: [
          "Failed to send email. Please check your internet connection and try again.",
        ],
      },
      { status: 500 },
    );
  }
}
