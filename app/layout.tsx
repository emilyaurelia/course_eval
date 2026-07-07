import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  // P1: the product is named and described as a reflection aid, never as a
  // scoring or ranking instrument.
  title: "Teaching Reflection — SET Insights",
  description:
    "A formative, reflection-first view of your student evaluations of teaching.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
