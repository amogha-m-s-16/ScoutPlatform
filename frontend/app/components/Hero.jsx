'use client'

import React from 'react'
import { Plus_Jakarta_Sans } from 'next/font/google'
import Link from 'next/link'
import { IoMdArrowForward } from "react-icons/io";
import { motion, useReducedMotion } from 'framer-motion'

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
})

const HERO_LINES = [
  "Where rural talent",
  "gets discovered and",
  "goes further.",
];

const Hero = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className={`${jakarta.className} overflow-x-hidden flex flex-col items-center pt-16 md:pt-24 px-6 sm:px-10 lg:px-24`}>

      <h1 className='text-4xl md:text-6xl lg:text-7xl text-center lg:leading-[1.08] font-bold tracking-tight'>
        {HERO_LINES.map((line, index) => (
          <span key={line} className='block overflow-hidden pb-1'>
            <motion.span
              className='block'
              initial={prefersReducedMotion ? false : { y: "105%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              transition={{
                duration: 0.75,
                delay: 0.12 + index * 0.09,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {line}
            </motion.span>
          </span>
        ))}
      </h1>

      <motion.p
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className='font-semibold text-center text-neutral-400 text-[15px] md:text-[17px] pt-7 lg:pt-10 lg:text-[19px] max-w-2xl'
      >
        A platform connecting promising athletes from rural communities with scouts, coaches and opportunities.
      </motion.p>

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.52, ease: [0.22, 1, 0.36, 1] }}
        className='flex gap-3 pt-7 lg:gap-5 lg:pt-12'
      >
        <Link href="/talents" className='font-medium text-white bg-black rounded-full px-5 py-2.5 cursor-pointer hover:bg-black/85 duration-200'>
          Explore athletes
        </Link>

        <Link href="/#about" className='flex items-center bg-neutral-200 font-medium px-5 py-2.5 hover:bg-neutral-300 rounded-full cursor-pointer duration-300'>
          See more <IoMdArrowForward className='ml-1 mt-0.5'/>
        </Link>
      </motion.div>
    </section>
  )
}

export default Hero
