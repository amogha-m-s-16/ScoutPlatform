'use client'

import React, { useEffect, useState } from 'react'
import { Plus_Jakarta_Sans } from 'next/font/google'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FiMenu, FiX } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
})

const Navbar = () => {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [scroll, setScroll] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScroll(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    router.push('/');
  };

  const scrolled = scroll
    ? 'bg-white/80 backdrop-blur-xs border-b-2 border-neutral-100'
    : 'bg-white border-b-2 border-transparent';

  const profileHref = user?.has_athlete_profile && user?.athlete_username
    ? `/athletes/${user.athlete_username}`
    : '/profile/edit';

  return (
    <header className={`${jakarta.className} relative z-50 w-full ${scrolled}`}>
      {/* Desktop Navbar */}
      <div className="hidden md:flex md:justify-between items-center py-3 px-10 lg:px-20 font-semibold">
        <Link href="/">
          <img src="/logo.png" alt="Rural Scout Logo" className="h-10 w-15 mt-1" />
        </Link>

        <ul className="flex gap-10">
          <li>
            <Link href="/#about" className="hover:text-neutral-500 duration-200">
              About
            </Link>
          </li>
          <li>
            <Link href="/talents" className="hover:text-neutral-500 duration-200">
              Talents
            </Link>
          </li>
        </ul>

        {user ? (
          <div className="flex items-center gap-6">
            <Link href={profileHref} className="hover:text-neutral-500 duration-200">
              {user.has_athlete_profile ? 'My Profile' : 'Create Profile'}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="cursor-pointer bg-black text-white rounded-full px-4 py-2 hover:bg-black/85 duration-200"
            >
              Log out
            </button>
          </div>
        ) : (
          <div className="flex gap-10 items-center">
            <Link href="/login" className="cursor-pointer px-5 py-2 hover:text-neutral-500 duration-200">
              Log in
            </Link>
            <Link href="/signin" className="cursor-pointer bg-black text-white rounded-full px-4 py-2 hover:bg-black/85 duration-200">
              Get Started
            </Link>
          </div>
        )}
      </div>

      {/* Mobile Navbar */}
      <div className="flex md:hidden justify-between items-center py-3 px-6 font-semibold">
        <Link href="/" onClick={() => setMenuOpen(false)}>
          <img src="/logo.png" alt="Rural Scout Logo" className="h-9 w-13" />
        </Link>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="text-2xl text-black p-1 cursor-pointer"
        >
          {menuOpen ? <FiX /> : <FiMenu />}
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      {menuOpen && (
        <div className="md:hidden bg-white border-t border-neutral-100 px-6 py-5 flex flex-col gap-4 font-semibold">
          <Link href="/#about" onClick={() => setMenuOpen(false)} className="py-1 hover:text-neutral-500">
            About
          </Link>
          <Link href="/talents" onClick={() => setMenuOpen(false)} className="py-1 hover:text-neutral-500">
            Talents
          </Link>

          {user ? (
            <>
              <Link href={profileHref} onClick={() => setMenuOpen(false)} className="py-1 hover:text-neutral-500">
                {user.has_athlete_profile ? 'My Profile' : 'Create Profile'}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full bg-black text-white rounded-full px-4 py-2.5 text-center cursor-pointer"
              >
                Log out
              </button>
            </>
          ) : (
            <div className="flex flex-col gap-3 pt-2">
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="w-full text-center border border-black/15 rounded-full px-4 py-2.5"
              >
                Log in
              </Link>
              <Link
                href="/signin"
                onClick={() => setMenuOpen(false)}
                className="w-full text-center bg-black text-white rounded-full px-4 py-2.5"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  )
}

export default Navbar
