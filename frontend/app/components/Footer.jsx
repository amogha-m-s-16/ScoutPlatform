import React from 'react'
import Link from 'next/link'
import { Plus_Jakarta_Sans } from 'next/font/google'

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
})

const Footer = () => {
  return (
    <footer className={`${jakarta.className} bg-black text-white px-6 md:px-14 lg:px-20 py-16`}>
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between gap-12 pb-12 border-b border-white/10">
        <div className="max-w-sm">
          <Link href="/" className="inline-block mb-4">
            <img src="/white-logo.png" alt="Rural Scout" className="h-9 w-13" />
          </Link>
          <p className="text-sm text-neutral-400 leading-relaxed">
            Bridging the gap between rural sporting talent and verified scouts, coaches, and opportunities.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-10 text-sm">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Platform</p>
            <ul className="space-y-2 text-neutral-300">
              <li><Link href="/talents" className="hover:text-white transition">Explore Talents</Link></li>
              <li><Link href="/#about" className="hover:text-white transition">About</Link></li>
              <li><Link href="/profile/edit" className="hover:text-white transition">Athlete Profile</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Account</p>
            <ul className="space-y-2 text-neutral-300">
              <li><Link href="/login" className="hover:text-white transition">Log in</Link></li>
              <li><Link href="/signin" className="hover:text-white transition">Get Started</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Legal</p>
            <ul className="space-y-2 text-neutral-300">
              <li><Link href="/terms" className="hover:text-white transition">Terms of Service</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
        <p>© {new Date().getFullYear()} Rural Scout. All rights reserved.</p>
        <p>Karnataka, India</p>
      </div>
    </footer>
  )
}

export default Footer
