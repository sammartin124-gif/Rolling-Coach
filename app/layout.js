import "./globals.css";

export const metadata = {
  title: "Rolling Coach",
  description: "Tag your BJJ rolls and get a coaching summary",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
