"use client";

import React, { useEffect, useState } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiArrowLeft, FiCamera, FiCheck, FiPlus, FiTrash2, FiUser } from "react-icons/fi";
import { apiFetch, resolveMediaUrl } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
});

export default function ProfileEditorClient() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();

  const [form, setForm] = useState({
    username: "",
    talent_category: "",
    sport: "",
    specialization: "",
    location: "",
    address: "",
    biography: "",
    achievements: "",
    experience: "",
  });

  const [profilePhoto, setProfilePhoto] = useState(null);
  const [additionalPhotos, setAdditionalPhotos] = useState([]);
  const [hasProfile, setHasProfile] = useState(false);

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }

    let cancelled = false;
    const loadProfile = async () => {
      setLoadingProfile(true);
      try {
        const data = await apiFetch("/api/athletes/me");
        if (cancelled) return;
        setHasProfile(true);
        setForm({
          username: data.username || "",
          talent_category: data.talent_category || "",
          sport: data.sport || "",
          specialization: data.specialization || "",
          location: data.location || "",
          address: data.address || "",
          biography: data.biography || "",
          achievements: data.achievements || "",
          experience: data.experience || "",
        });
        setProfilePhoto(data.profile_photo || null);
        setAdditionalPhotos(data.additional_photos || []);
      } catch (err) {
        if (!cancelled && err.status !== 404) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    };

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, router]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]:
        name === "username"
          ? value.toLowerCase().replace(/[^a-z0-9-]/g, "")
          : value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        ...form,
        username: form.username.trim() || null,
      };
      const updated = await apiFetch("/api/athletes/me", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setHasProfile(true);
      setForm((prev) => ({ ...prev, username: updated.username }));
      setProfilePhoto(updated.profile_photo || null);
      setAdditionalPhotos(updated.additional_photos || []);
      await refreshUser();
      setSuccess("Profile saved successfully.");
    } catch (err) {
      setError(err.message || "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!hasProfile) {
      setError("Please save your basic profile details first before uploading a photograph.");
      return;
    }

    setUploadingAvatar(true);
    setError("");
    setSuccess("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const updated = await apiFetch("/api/athletes/me/photo", {
        method: "POST",
        body: fd,
      });
      setProfilePhoto(updated.profile_photo);
      setSuccess("Profile photograph updated.");
    } catch (err) {
      setError(err.message || "Failed to upload photograph.");
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const handleGalleryUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!hasProfile) {
      setError("Please save your basic profile details first before adding gallery photos.");
      return;
    }

    setUploadingGallery(true);
    setError("");
    setSuccess("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const updated = await apiFetch("/api/athletes/me/gallery", {
        method: "POST",
        body: fd,
      });
      setAdditionalPhotos(updated.additional_photos || []);
      setSuccess("Photograph added to gallery.");
    } catch (err) {
      setError(err.message || "Failed to upload gallery photograph.");
    } finally {
      setUploadingGallery(false);
      e.target.value = "";
    }
  };

  const handleRemoveGallery = async (photoUrl) => {
    setError("");
    try {
      const updated = await apiFetch(
        `/api/athletes/me/gallery?photo_url=${encodeURIComponent(photoUrl)}`,
        { method: "DELETE" }
      );
      setAdditionalPhotos(updated.additional_photos || []);
    } catch (err) {
      setError(err.message || "Failed to remove photograph.");
    }
  };

  if (authLoading || loadingProfile) {
    return (
      <div className={`${jakarta.className} min-h-screen bg-white px-6 md:px-14 lg:px-24 py-16`}>
        <div className="max-w-3xl mx-auto animate-pulse space-y-6">
          <div className="h-8 w-48 bg-neutral-200 rounded-full" />
          <div className="h-64 w-full bg-neutral-100 rounded-3xl" />
        </div>
      </div>
    );
  }

  const avatarSrc = resolveMediaUrl(profilePhoto);

  return (
    <section className={`${jakarta.className} min-h-screen bg-white text-black px-6 md:px-14 lg:px-24 py-12 md:py-16`}>
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-4 pb-8 border-b border-black/10">
          <Link
            href="/talents"
            className="inline-flex items-center gap-2 text-sm font-medium text-neutral-500 hover:text-black transition"
          >
            <FiArrowLeft />
            <span>Back to Talents</span>
          </Link>

          {hasProfile && form.username && (
            <Link
              href={`/athletes/${form.username}`}
              className="text-sm font-semibold bg-[#f7f7f7] hover:bg-neutral-200 px-4 py-2 rounded-full transition"
            >
              View Public Profile
            </Link>
          )}
        </div>

        <div className="py-8">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            {hasProfile ? "Edit Your Athlete Profile" : "Complete Your Athlete Profile"}
          </h1>
          <p className="mt-2 text-sm md:text-base text-neutral-500">
            Share your sporting discipline, location, achievements, and photographs so scouts can discover you.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-6 rounded-2xl bg-neutral-100 border border-black/10 px-4 py-3 text-sm text-black flex items-center gap-2">
            <FiCheck className="text-base shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Profile Photo Card */}
        <div className="mb-8 rounded-3xl bg-[#f7f7f7] p-6 border border-black/5 flex flex-col sm:flex-row items-center gap-6">
          <div className="h-28 w-28 rounded-3xl bg-neutral-200 overflow-hidden shrink-0 flex items-center justify-center">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={user?.full_name || "Athlete"}
                className="h-full w-full object-cover"
              />
            ) : (
              <FiUser className="text-3xl text-neutral-400" />
            )}
          </div>

          <div className="flex-1 text-center sm:text-left">
            <h2 className="font-bold text-base">Profile Photograph</h2>
            <p className="text-xs text-neutral-500 mt-1">
              JPG, PNG or WEBP up to 5MB. {!hasProfile && "Save your details below first to enable upload."}
            </p>
            <label className="mt-3 inline-flex items-center gap-2 bg-black text-white text-xs font-medium px-4 py-2 rounded-full hover:bg-black/85 cursor-pointer transition">
              <FiCamera />
              <span>{uploadingAvatar ? "Uploading..." : "Upload Photo"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                disabled={uploadingAvatar}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
                Sport *
              </label>
              <input
                type="text"
                name="sport"
                value={form.sport}
                onChange={handleChange}
                placeholder="e.g. Athletics, Football, Cricket"
                required
                className="w-full bg-[#f7f7f7] border border-transparent focus:border-black/25 focus:bg-white rounded-2xl px-4 py-3 text-sm outline-none transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
                Talent Category *
              </label>
              <input
                type="text"
                name="talent_category"
                value={form.talent_category}
                onChange={handleChange}
                placeholder="e.g. Sprinter, Midfielder, Fast Bowler"
                required
                className="w-full bg-[#f7f7f7] border border-transparent focus:border-black/25 focus:bg-white rounded-2xl px-4 py-3 text-sm outline-none transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
                Specialization
              </label>
              <input
                type="text"
                name="specialization"
                value={form.specialization}
                onChange={handleChange}
                placeholder="e.g. 100m & 200m Sprint"
                className="w-full bg-[#f7f7f7] border border-transparent focus:border-black/25 focus:bg-white rounded-2xl px-4 py-3 text-sm outline-none transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
                Public Profile Username
              </label>
              <input
                type="text"
                name="username"
                value={form.username}
                onChange={handleChange}
                placeholder="auto-generated if left blank"
                minLength={3}
                className="w-full bg-[#f7f7f7] border border-transparent focus:border-black/25 focus:bg-white rounded-2xl px-4 py-3 text-sm outline-none transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
                Location (District / State) *
              </label>
              <input
                type="text"
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="e.g. Mandya, Karnataka"
                required
                className="w-full bg-[#f7f7f7] border border-transparent focus:border-black/25 focus:bg-white rounded-2xl px-4 py-3 text-sm outline-none transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
                Full Address / Club Ground
              </label>
              <input
                type="text"
                name="address"
                value={form.address}
                onChange={handleChange}
                placeholder="Village, Taluk, District"
                className="w-full bg-[#f7f7f7] border border-transparent focus:border-black/25 focus:bg-white rounded-2xl px-4 py-3 text-sm outline-none transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
              Experience
            </label>
            <input
              type="text"
              name="experience"
              value={form.experience}
              onChange={handleChange}
              placeholder="e.g. 4 years district & state level competitions"
              className="w-full bg-[#f7f7f7] border border-transparent focus:border-black/25 focus:bg-white rounded-2xl px-4 py-3 text-sm outline-none transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
              Short Biography
            </label>
            <textarea
              name="biography"
              value={form.biography}
              onChange={handleChange}
              rows={4}
              placeholder="Tell scouts about your sporting journey, training routine, and goals..."
              className="w-full bg-[#f7f7f7] border border-transparent focus:border-black/25 focus:bg-white rounded-2xl px-4 py-3 text-sm outline-none transition resize-y"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
              Achievements & Records
            </label>
            <textarea
              name="achievements"
              value={form.achievements}
              onChange={handleChange}
              rows={3}
              placeholder="List medals, personal bests, or tournament selections..."
              className="w-full bg-[#f7f7f7] border border-transparent focus:border-black/25 focus:bg-white rounded-2xl px-4 py-3 text-sm outline-none transition resize-y"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto bg-black text-white font-semibold text-sm px-8 py-3 rounded-full hover:bg-black/85 disabled:opacity-50 transition cursor-pointer"
            >
              {saving ? "Saving..." : hasProfile ? "Save Changes" : "Publish Athlete Profile"}
            </button>
          </div>
        </form>

        {/* Additional Gallery Photos */}
        {hasProfile && (
          <div className="mt-12 pt-8 border-t border-black/10">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-bold text-lg">Additional Photographs</h2>
                <p className="text-xs text-neutral-500">
                  Add up to 8 match or training photographs ({additionalPhotos.length}/8).
                </p>
              </div>
              {additionalPhotos.length < 8 && (
                <label className="inline-flex items-center gap-1.5 bg-[#f7f7f7] hover:bg-neutral-200 text-black text-xs font-semibold px-4 py-2 rounded-full cursor-pointer transition">
                  <FiPlus />
                  <span>{uploadingGallery ? "Uploading..." : "Add Photo"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleGalleryUpload}
                    disabled={uploadingGallery}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {additionalPhotos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                {additionalPhotos.map((photoUrl, idx) => (
                  <div
                    key={`${photoUrl}-${idx}`}
                    className="relative group aspect-square rounded-2xl overflow-hidden bg-[#f7f7f7] border border-black/10"
                  >
                    <img
                      src={resolveMediaUrl(photoUrl)}
                      alt={`Gallery ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveGallery(photoUrl)}
                      aria-label="Remove photograph"
                      className="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/75 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer"
                    >
                      <FiTrash2 className="text-xs" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
