import React from "react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import AthleteProfileClient from "./AthleteProfileClient";

export default async function AthleteProfilePage({ params }) {
  const { username } = await params;

  return (
    <main>
      <Navbar />
      <AthleteProfileClient identifier={username} />
      <Footer />
    </main>
  );
}
