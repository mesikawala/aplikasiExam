import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "EduTest — Sistem Informasi Akademik & Ujian Online (CBT)",
    template: "%s | EduTest",
  },
  description:
    "Platform sistem informasi akademik dan ujian berbasis komputer (CBT) untuk sekolah. Mendukung Admin, Guru, Siswa, dan Pengunjung.",
  applicationName: "EduTest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-slate-900">
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}