import React from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import TalentsClient from "./TalentsClient";

export const metadata = {
  title: "Talents | Rural Scout",
  description: "Discover promising rural athletes across sports, categories, and regions.",
};

export default function TalentsPage() {
  return (
    <main>
      <Navbar />
      <TalentsClient />
      <Footer />
    </main>
  );
}
