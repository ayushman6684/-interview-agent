import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Debrief — The AI Cohort Interview Agent",
  description:
    "A live, adaptive technical interview agent for AI Cohort graduates — personalized to each candidate's actual learning journey.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
