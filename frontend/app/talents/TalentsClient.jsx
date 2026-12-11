"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { FiMapPin, FiSearch, FiUser, FiX } from "react-icons/fi";
import { IoMdArrowForward } from "react-icons/io";
import { apiFetch, resolveMediaUrl } from "../lib/api";
import { useAuth } from "../context/AuthContext";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
});

export default function TalentsClient() {
  const { user } = useAuth();
  const [athletes, setAthletes] = useState([]);
  const [filters, setFilters] = useState({
    sports: [],
    talent_categories: [],
    locations: [],
  });
  const [search, setSearch] = useState("");
  const [sport, setSport] = useState("All");
  const [talentCategory, setTalentCategory] = useState("All");
  const [location, setLocation] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAthletes = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (sport !== "All") params.set("sport", sport);
      if (talentCategory !== "All") params.set("talent_category", talentCategory);
      if (location !== "All") params.set("location", location);

      const query = params.toString();
      const data = await apiFetch(`/api/athletes${query ? `?${query}` : ""}`);
      setAthletes(data.items || []);
      if (data.filters) {
        setFilters(data.filters);
      }
    } catch (err) {
      setError(err.message || "Unable to load athletes right now.");
    } finally {
      setLoading(false);
    }
  }, [search, sport, talentCategory, location]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAthletes();
    }, 220);
    return () => clearTimeout(timer);
  }, [fetchAthletes]);

  const hasActiveFilters =
    search.trim() !== "" ||
    sport !== "All" ||
    talentCategory !== "All" ||
    location !== "All";

  const clearFilters = () => {
    setSearch("");
    setSport("All");
    setTalentCategory("All");
    setLocation("All");
  };

  return (
    <section
      className={`${jakarta.className} min-h-screen bg-white text-black px-6 md:px-14 lg:px-20 py-14 md:py-20`}
    >
      <div className="max-w-7xl mx-auto">
        
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 pb-10 border-b border-black/10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400 mb-3">
              Talent Directory
            </p>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-tight">
              Discover rural athletes ready for the next level.
            </h1>
            <p className="mt-4 text-neutral-500 text-sm md:text-base font-medium">
              Browse verified profiles by sport, talent category, and region.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <Link
                href="/profile/edit"
                className="inline-flex items-center gap-2 bg-black text-white text-sm font-medium px-5 py-2.5 rounded-full hover:bg-black/85 duration-200"
              >
                <span>{user.has_athlete_profile ? "Edit My Profile" : "Create Athlete Profile"}</span>
                <IoMdArrowForward />
              </Link>
            ) : (
              <Link
                href="/signin"
                className="inline-flex items-center gap-2 bg-black text-white text-sm font-medium px-5 py-2.5 rounded-full hover:bg-black/85 duration-200"
              >
                <span>Register as Athlete</span>
                <IoMdArrowForward />
              </Link>
            )}
          </div>
        </div>

        <div className="py-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">

            <div className="md:col-span-5 relative">
              <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400 text-base" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by athlete name, sport, or location..."
                aria-label="Search athletes"
                className="w-full bg-[#f7f7f7] border border-transparent focus:border-black/20 focus:bg-white rounded-full pl-11 pr-4 py-3 text-sm outline-none transition"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value)}
                aria-label="Filter by sport"
                className="w-full bg-[#f7f7f7] border border-transparent focus:border-black/20 focus:bg-white rounded-full px-4 py-3 text-sm font-medium outline-none transition cursor-pointer"
              >
                <option value="All">All Sports</option>
                {filters.sports.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={talentCategory}
                onChange={(e) => setTalentCategory(e.target.value)}
                aria-label="Filter by talent category"
                className="w-full bg-[#f7f7f7] border border-transparent focus:border-black/20 focus:bg-white rounded-full px-4 py-3 text-sm font-medium outline-none transition cursor-pointer"
              >
                <option value="All">All Talent Categories</option>
                {filters.talent_categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                aria-label="Filter by location"
                className="w-full bg-[#f7f7f7] border border-transparent focus:border-black/20 focus:bg-white rounded-full px-4 py-3 text-sm font-medium outline-none transition cursor-pointer"
              >
                <option value="All">All Locations</option>
                {filters.locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-neutral-500 pt-1">
            <span>
              {loading
                ? "Loading athletes..."
                : `${athletes.length} ${athletes.length === 1 ? "athlete" : "athletes"} found`}
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-black font-semibold hover:underline cursor-pointer"
              >
                <FiX className="text-sm" />
                Clear filters
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-3xl bg-[#f7f7f7] border border-black/10 p-8 text-center my-6">
            <p className="text-sm font-medium text-neutral-700">{error}</p>
            <button
              type="button"
              onClick={fetchAthletes}
              className="mt-4 bg-black text-white text-xs font-medium px-5 py-2 rounded-full hover:bg-black/85 cursor-pointer"
            >
              Try again
            </button>
          </div>
        )}

        {loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 py-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="rounded-4xl bg-[#f7f7f7] overflow-hidden animate-pulse"
              >
                <div className="h-72 w-full bg-neutral-200" />
                <div className="p-6 space-y-3">
                  <div className="h-5 w-2/3 bg-neutral-200 rounded-full" />
                  <div className="h-4 w-1/2 bg-neutral-200 rounded-full" />
                  <div className="h-4 w-1/3 bg-neutral-200 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && athletes.length === 0 && (
          <div className="rounded-4xl bg-[#f7f7f7] px-8 py-20 text-center my-4">
            <h2 className="text-2xl font-bold text-black">No athletes matched your search</h2>
            <p className="mt-2 text-sm text-neutral-500 max-w-md mx-auto">
              {hasActiveFilters
                ? "Try broadening your search or clearing one of the active filters."
                : "Be the first athlete to publish a verified profile on Rural Scout."}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="bg-black text-white text-sm font-medium px-5 py-2.5 rounded-full hover:bg-black/85 cursor-pointer"
                >
                  Reset filters
                </button>
              ) : (
                <Link
                  href={user ? "/profile/edit" : "/signin"}
                  className="bg-black text-white text-sm font-medium px-5 py-2.5 rounded-full hover:bg-black/85"
                >
                  {user ? "Create Athlete Profile" : "Join Rural Scout"}
                </Link>
              )}
            </div>
          </div>
        )}

        {!loading && !error && athletes.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 py-4">
            {athletes.map((athlete) => {
              const photoSrc = resolveMediaUrl(athlete.profile_photo);
              return (
                <Link
                  key={athlete.id}
                  href={`/athletes/${athlete.username}`}
                  className="group flex flex-col justify-between rounded-4xl bg-[#f7f7f7] overflow-hidden border border-black/5 hover:border-black/20 transition-all duration-300"
                >
                  <div>

                    <div className="relative h-76 w-full bg-neutral-200 overflow-hidden">
                      {photoSrc ? (
                        <img
                          src={photoSrc}
                          alt={athlete.full_name}
                          className="h-full w-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      ) : (
                        <div className="h-full w-full flex flex-col items-center justify-center text-neutral-400">
                          <FiUser className="text-4xl mb-2" />
                          <span className="text-xs font-medium">No photograph yet</span>
                        </div>
                      )}
                    </div>

                    <div className="p-6">
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="text-xl font-bold text-black tracking-tight group-hover:underline">
                          {athlete.full_name}
                        </h2>
                        <span className="shrink-0 text-xs font-semibold bg-white text-black px-3 py-1 rounded-full border border-black/10">
                          {athlete.sport}
                        </span>
                      </div>

                      <p className="mt-1.5 text-sm font-semibold text-neutral-600">
                        {athlete.talent_category}
                      </p>

                      <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-neutral-500">
                        <FiMapPin className="text-sm shrink-0" />
                        <span className="truncate">{athlete.location}</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-1 flex items-center justify-between text-xs font-semibold text-black">
                    <span>View Profile</span>
                    <IoMdArrowForward className="text-base group-hover:translate-x-1 transition-transform duration-200" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
