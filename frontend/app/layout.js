import "./globals.css";
import SmoothScroll from "./components/SmoothScroll";
import PageTransition from "./components/PageTransition";
import { AuthProvider } from "./context/AuthContext";


export const metadata = {
  title: "Rural Scout | Discover Rural Sporting Talent",
  description: "Connecting promising rural athletes with scouts, coaches, and opportunities.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <AuthProvider>
          <SmoothScroll>
            <PageTransition>{children}</PageTransition>
          </SmoothScroll>
        </AuthProvider>
      </body>
    </html>
  );
}
