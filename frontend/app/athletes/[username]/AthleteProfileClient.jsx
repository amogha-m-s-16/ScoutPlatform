"use client";

import React, { useEffect, useState } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import {
  FiArrowLeft,
  FiAward,
  FiClock,
  FiEdit2,
  FiMapPin,
  FiUser,
} from "react-icons/fi";
import { apiFetch, resolveMediaUrl } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
});

export default function AthleteProfileClient({ identifier }) {
  const { user } = useAuth();
  const [athlete, setAthlete] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activePhoto, setActivePhoto] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await apiFetch(`/api/athletes/${encodeURIComponent(identifier)}`);
        if (!cancelled) {
          setAthlete(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Athlete profile not found.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [identifier]);

  if (loading) {
    return (
      <div className={`${jakarta.className} min-h-screen bg-white px-6 md:px-14 lg:px-24 py-16`}>
        <div className="max-w-5xl mx-auto animate-pulse space-y-8">
          <div className="h-5 w-32 bg-neutral-200 rounded-full" />
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5 h-96 bg-neutral-200 rounded-4xl" />
            <div className="md:col-span-7 space-y-4 py-4">
              <div className="h-10 w-2/3 bg-neutral-200 rounded-full" />
              <div className="h-5 w-1/2 bg-neutral-200 rounded-full" />
              <div className="h-28 w-full bg-neutral-200 rounded-3xl mt-6" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !athlete) {
    return (
      <div className={`${jakarta.className} min-h-[75vh] bg-white px-6 py-24 flex flex-col items-center justify-center text-center`}>
        <h1 className="text-3xl font-bold text-black">Profile Not Found</h1>
        <p className="mt-3 text-sm text-neutral-500 max-w-md">
          {error || "This athlete profile does not exist or may have been removed."}
        </p>
        <Link
          href="/talents"
          className="mt-6 inline-flex items-center gap-2 bg-black text-white text-sm font-medium px-5 py-2.5 rounded-full hover:bg-black/85"
        >
          <FiArrowLeft />
          <span>Back to Talents</span>
        </Link>
      </div>
    );
  }

  const isOwner = Boolean(user && user.id === athlete.user_id);
  const profilePhotoUrl = resolveMediaUrl(athlete.profile_photo);
  const galleryUrls = (athlete.additional_photos || [])
    .map((p) => resolveMediaUrl(p))
    .filter(Boolean);

  return (
    <section className={`${jakarta.className} min-h-screen bg-white text-black px-6 md:px-14 lg:px-24 py-12 md:py-16`}>
      <div className="max-w-5xl mx-auto">
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between gap-4 pb-8">
          <Link
            href="/talents"
            className="inline-flex items-center gap-2 text-sm font-medium text-neutral-500 hover:text-black transition"
          >
            <FiArrowLeft />
            <span>Back to Talents</span>
          </Link>

          {isOwner && (
            <Link
              href="/profile/edit"
              className="inline-flex items-center gap-2 bg-black text-white text-sm font-medium px-5 py-2.5 rounded-full hover:bg-black/85 transition"
            >
              <FiEdit2 className="text-xs" />
              <span>Edit Profile</span>
            </Link>
          )}
        </div>

        {/* Main Profile Hero */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-start">
          {/* Profile Photograph */}
          <div className="md:col-span-5">
            <div className="aspect-[4/5] w-full rounded-4xl bg-[#f7f7f7] overflow-hidden border border-black/10">
              {profilePhotoUrl ? (
                <img
                  src={profilePhotoUrl}
                  alt={athlete.full_name}
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div className="h-full w-full flex flex-col items-center justify-center text-neutral-400">
                  <FiUser className="text-5xl mb-3" />
                  <span className="text-xs font-medium">No profile photograph</span>
                </div>
              )}
            </div>
          </div>

          {/* Core Details */}
          <div className="md:col-span-7 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="text-xs font-semibold bg-black text-white px-3.5 py-1 rounded-full">
                  {athlete.sport}
                </span>
                <span className="text-xs font-semibold bg-[#f7f7f7] text-neutral-700 px-3.5 py-1 rounded-full border border-black/10">
                  {athlete.talent_category}
                </span>
              </div>

              <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-black">
                {athlete.full_name}
              </h1>

              {athlete.specialization && (
                <p className="mt-2 text-base md:text-lg font-medium text-neutral-500">
                  {athlete.specialization}
                </p>
              )}

              <p className="mt-2 text-xs font-medium text-neutral-400">
                @{athlete.username}
              </p>
            </div>

            {/* Location & Address */}
            <div className="rounded-3xl bg-[#f7f7f7] p-5 space-y-2 border border-black/5">
              <div className="flex items-start gap-2.5 text-sm font-medium text-black">
                <FiMapPin className="mt-0.5 text-neutral-500 shrink-0" />
                <div>
                  <p>{athlete.location}</p>
                  {athlete.address && (
                    <p className="text-xs text-neutral-500 mt-0.5">{athlete.address}</p>
                  )}
                </div>
              </div>

              {athlete.experience && (
                <div className="flex items-start gap-2.5 text-sm font-medium text-black pt-2 border-t border-black/5">
                  <FiClock className="mt-0.5 text-neutral-500 shrink-0" />
                  <div>
                    <span className="text-xs uppercase tracking-wider text-neutral-400 block">
                      Experience
                    </span>
                    <p>{athlete.experience}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Short Biography */}
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                Biography
              </h2>
              <p className="text-sm md:text-base leading-relaxed text-neutral-700 whitespace-pre-line">
                {athlete.biography || "No biography added yet."}
              </p>
            </div>

            {/* Achievements */}
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                <FiAward className="text-neutral-500" />
                <span>Achievements & Honors</span>
              </h2>
              <div className="rounded-3xl bg-[#f7f7f7] p-5 border border-black/5">
                <p className="text-sm md:text-base leading-relaxed text-neutral-800 whitespace-pre-line">
                  {athlete.achievements || "No achievements listed yet."}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Additional Photographs */}
        {galleryUrls.length > 0 && (
          <div className="mt-16 pt-12 border-t border-black/10">
            <h2 className="text-2xl font-bold tracking-tight mb-6">
              Training & Match Photographs
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {galleryUrls.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActivePhoto(url)}
                  className="group aspect-[4/3] w-full rounded-3xl overflow-hidden bg-[#f7f7f7] border border-black/10 cursor-pointer"
                >
                  <img
                    src={url}
                    alt={`${athlete.full_name} gallery ${idx + 1}`}
                    className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Simple Lightbox for Gallery */}
      {activePhoto && (
        <div
          onClick={() => setActivePhoto(null)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-6 cursor-pointer"
        >
          <img
            src={activePhoto}
            alt="Athlete photograph"
            className="max-h-[85vh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}
    </section>
  );
}
