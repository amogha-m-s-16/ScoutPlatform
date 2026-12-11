import React from "react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import ProfileEditorClient from "./ProfileEditorClient";

export const metadata = {
  title: "Athlete Profile | Rural Scout",
  description: "Create or update your Rural Scout athlete profile.",
};

export default function EditProfilePage() {
  return (
    <main>
      <Navbar />
      <ProfileEditorClient />
      <Footer />
    </main>
  );
}
