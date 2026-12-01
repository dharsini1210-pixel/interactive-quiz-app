import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'QuizPulse • Interactive Developer & Tech Quiz App',
  description:
    'Test your skills across Web Development, JavaScript & React, CS Fundamentals, and Cloud Tech with timed quizzes and instant explanations.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.className} min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-indigo-100 selection:text-indigo-700`}
      >
        {children}
      </body>
    </html>
  );
}