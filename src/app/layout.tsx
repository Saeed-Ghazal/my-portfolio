import type { Metadata } from "next";
import { Chakra_Petch, Host_Grotesk } from "next/font/google";
import { siteUrl } from "@/lib/site";
import { getSiteContent } from "@/lib/site-content";
import "./globals.css";

const hostGrotesk = Host_Grotesk({
  variable: "--font-host-grotesk",
  subsets: ["latin"],
});

// For the name and the titles. Its cut corners go with the robot.
const chakraPetch = Chakra_Petch({
  variable: "--font-chakra-petch",
  weight: ["600", "700"],
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getSiteContent();
  const title = `${profile.fullName}, ${profile.title}`;
  const description = `Portfolio of ${profile.fullName}, an AI engineer working across computer vision, robotics and 3D design.`;

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    openGraph: {
      title,
      description,
      url: "/",
      type: "website",
      siteName: profile.fullName,
    },
    twitter: { card: "summary_large_image" },
  };
}

// Applies a saved light theme before first paint. Dark is the default.
const themeScript = `try{if(localStorage.getItem("theme")==="light")document.documentElement.dataset.theme="light"}catch{}`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${hostGrotesk.variable} ${chakraPetch.variable} antialiased`}
      suppressHydrationWarning
    >
      <body className="font-sans">
        {/* Kept out of <head>: Netlify adds a comment there, and React fails to hydrate an element next to it. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {children}
      </body>
    </html>
  );
}
